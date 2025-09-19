// Suppress Electron security warning messages in packaged app
// set before requiring electron so it takes effect early
process.env.ELECTRON_DISABLE_SECURITY_WARNINGS = 'true'

const { app, BrowserWindow, ipcMain, dialog, Tray, Menu } = require('electron')
const { spawn } = require('node:child_process')
const path = require('node:path')
const fs = require('node:fs/promises')
// synchronous fs used by some dev helpers (existsSync etc.)
const fsSync = require('fs')
const crypto = require('node:crypto')
const { PDFDocument, StandardFonts, rgb } = require('pdf-lib')

const isDev = !!process.env.VITE_DEV_SERVER_URL

// Enable DEBUG_ELECTRON automatically in development so DevTools open on errors.
// This helps capture renderer errors during local runs; packagers won't be affected
// because `isDev` should be false in a packaged build.
// If running in development (not packaged), enable DEBUG_ELECTRON so renderer
// DevTools will open automatically and capture errors for easier debugging.
if (!process.env.DEBUG_ELECTRON && !app.isPackaged) {
  process.env.DEBUG_ELECTRON = '1'
}
let win = null
let tray = null
let isQuiting = false

async function createWindow () {
  win = new BrowserWindow({
    width: 1280,
    height: 860,
    backgroundColor: '#0b0f1a',
    show: false,
    autoHideMenuBar: true, // hide menu bar by default
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  // ensure menu hidden (double-safety)
  if (win && win.setMenuBarVisibility) win.setMenuBarVisibility(false)

  // prevent DevTools staying open: close it immediately if opened
  win.webContents.on('devtools-opened', () => {
    try { win.webContents.closeDevTools() } catch (e) { /* ignore */ }
  })

  if (isDev) {
    await win.loadURL(process.env.VITE_DEV_SERVER_URL)
    win.webContents.openDevTools({ mode: 'detach' })
  } else {
    // Try multiple locations for index.html depending on how files were packed
    const candidates = [
      path.join(__dirname, '../dist/index.html'),
      path.join(process.resourcesPath || '', 'app.asar', 'dist', 'index.html'),
      path.join(process.resourcesPath || '', 'app', 'dist', 'index.html'),
      path.join(process.resourcesPath || '', 'dist', 'index.html')
    ].filter(Boolean)
    let loaded = false
    for (const p of candidates) {
      try {
        // use fsSync to check existence outside asar boundaries
        if (fsSync.existsSync(p)) {
          await win.loadFile(p)
          loaded = true
          break
        }
      } catch (_) { /* try next */ }
    }
    if (!loaded) {
      // final attempt (may still throw and be caught by unhandledRejection)
      await win.loadFile(path.join(__dirname, '../dist/index.html'))
    }
  }
  win.once('ready-to-show', () => win && win.show())

  // intercept close/minimize: hide window to tray instead of quitting
  try {
    win.on('minimize', (e) => { try { e.preventDefault(); win.hide() } catch (err) {} })
    win.on('close', (e) => {
      if (!isQuiting) {
        e.preventDefault()
        try { win.hide() } catch (err) {}
      }
    })
  } catch (e) { /* ignore */ }
}

function createTray() {
  try {
    const iconPath = path.join(__dirname, 'bin', 'tray-icon.png')
    // Only create a Tray icon if the icon file exists; passing undefined can
    // throw "Argument must be a file path or a NativeImage" on some OSes.
    if (fsSync.existsSync(iconPath)) {
      tray = new Tray(iconPath)
    } else {
      tray = null
    }
    const contextMenu = Menu.buildFromTemplate([
      { label: 'Open', click: () => { if (win) { win.show(); win.focus() } } },
      { label: 'Quit', click: () => { isQuiting = true; app.quit(); } }
    ])
    if (tray) {
      tray.setToolTip('Cut & Stack Sorter')
      tray.setContextMenu(contextMenu)
      tray.on('double-click', () => { if (win) { win.show(); win.focus() } })
    }
  } catch (e) {
    console.warn('[MAIN] createTray error', e && e.message)
  }
}

// If DEBUG_ELECTRON is set to '1' in env, open DevTools to capture renderer errors
if (process.env.DEBUG_ELECTRON === '1') {
  app.on('browser-window-created', (_event, window) => {
    try { window.webContents.openDevTools({ mode: 'detach' }) } catch (e) { /* ignore */ }
  })
}

// also globally ensure any window created will auto-close devtools and hide menu
app.on('browser-window-created', (_event, window) => {
  try {
    if (window && window.webContents) {
      // Only auto-close devtools when not debugging
      if (process.env.DEBUG_ELECTRON !== '1') {
        window.webContents.on('devtools-opened', () => {
          try { window.webContents.closeDevTools() } catch(e) {}
        })
      }
    }
    if (window.setMenuBarVisibility) window.setMenuBarVisibility(false)
  } catch (e) { /* ignore */ }
})

app.whenReady().then(createWindow)
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow() })

ipcMain.handle('dialog:chooseOutputDir', async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog(win, {
    properties: ['openDirectory', 'createDirectory']
  })
  return canceled ? null : filePaths[0]
})

ipcMain.handle('dialog:choosePdfFiles', async (_evt, max) => {
  const { canceled, filePaths } = await dialog.showOpenDialog(win, {
    properties: ['openFile', 'multiSelections'],
    filters: [{ name: 'PDF', extensions: ['pdf'] }]
  })
  if (canceled) return []
  return filePaths.slice(0, max || 10)
})

ipcMain.handle('fs:readFile', async (_evt, p) => {
  const buf = await fs.readFile(p)
  return Buffer.from(buf).buffer
})

ipcMain.handle('util:randOutName', async (_evt, { platform, nPerSheet, plan, tail, base }) => {
  const now = new Date()
  const ts = `${now.getFullYear()}${String(now.getMonth()+1).padStart(2,'0')}${String(now.getDate()).padStart(2,'0')}-${String(now.getHours()).padStart(2,'0')}${String(now.getMinutes()).padStart(2,'0')}${String(now.getSeconds()).padStart(2,'0')}`
  const rand = crypto.randomBytes(4).toString('base64url').slice(0,5)
  const sha = crypto.createHash('sha1').update(`${platform}|${nPerSheet}|${plan}|${tail}|${base}|${ts}|${rand}`).digest('hex').slice(0,2).toUpperCase()
  const safe = (base || 'sorted').replace(/[^a-z0-9\-_.]+/ig,'_')
  return `${platform}_${nPerSheet}up_${plan.replace(/\s+/g,'-')}_${tail}_${ts}_${rand}_${sha}.pdf`
})

ipcMain.handle('pdf:exportOne', async (_evt, { srcPath, pagesOrder, highlights, outDir, outName }) => {
  const srcBytes = Buffer.from(await fs.readFile(srcPath))
  const src = await PDFDocument.load(srcBytes)
  const out = await PDFDocument.create()
  const fontBold = await out.embedFont(StandardFonts.HelveticaBold)

  for (let i = 0; i < pagesOrder.length; i++) {
    const idx = pagesOrder[i]
    if (idx === null || idx === undefined) {
      const [first] = await out.copyPages(src, [0])
      const size = first.getSize()
      out.addPage([size.width, size.height])
    } else {
      const [p] = await out.copyPages(src, [idx])
      out.addPage(p)
      const page = out.getPage(out.getPageCount()-1)
      const anns = (highlights && highlights[idx]) || []
      for (const h of anns) {
        if (!h || typeof h.value !== 'number' || h.value <= 1) continue
        const text = String(h.value)
        page.drawText(text, { x: h.x, y: h.y, size: h.size || 12, font: fontBold, color: rgb(0,0,0) })
      }
    }
    _evt.sender.send('progress:file', { srcPath, pct: Math.round((i+1)/pagesOrder.length*100) })
  }

  const bytes = await out.save()
  const outPath = path.join(outDir, outName)
  await fs.writeFile(outPath, bytes)
  return outPath
})

// add py:sort helper + handler (copied/adapted from electron/main.js)
function getPyScriptPath() {
  // Prefer packaged exe when app is packaged. In development or custom
  // layouts, attempt several reasonable fallbacks so the app doesn't rely on
  // a fixed working directory.
  const exeName = process.platform === 'win32' ? 'sort_labels_pdf_v4_fixed.exe' : 'sort_labels_pdf_v4_fixed'

  // Packaged application: resourcesPath/bin/<exe>
  try {
    if (app.isPackaged) {
      const p = path.join(process.resourcesPath, 'bin', exeName)
      return p
    }
  } catch (e) {
    // continue to fallbacks
  }

  // Development / custom layouts: try common locations in order:
  const cand = [
    // project/electron/bin (when running from project root)
    path.join(__dirname, 'bin', exeName),
    path.join(__dirname, '..', 'electron', 'bin', exeName),
    // project root
    path.join(__dirname, '..', 'bin', exeName),
    // sibling src location (python script) - run with python
    path.join(__dirname, '..', 'src', 'sort_labels_pdf_v4_fixed.py'),
    path.join(process.cwd(), 'electron', 'bin', exeName),
    path.join(process.cwd(), 'bin', exeName),
    path.join(process.cwd(), 'sort_labels_pdf_v4_fixed.py')
  ]

  for (const p of cand) {
    try {
      if (fsSync.existsSync(p)) return p
    } catch (e) {
      // ignore
    }
  }

  // final fallback: return packaged resources path (may not exist)
  return path.join(process.resourcesPath || process.cwd(), 'bin', exeName)
}

console.log('[MAIN] registering py:sort handler, python script path (dev):', getPyScriptPath())

ipcMain.handle('py:sort', async (_evt, payload = {}) => {
  console.log('[MAIN] py:sort invoked payload=', payload)
  try {
    const {
      platform, pdfPath, outDir, outName, nPerSheet, cutPlan, tailMode,
      pythonPath, scriptPath
    } = payload

    const py = pythonPath || (process.platform === 'win32' ? 'py' : 'python3')

    // Resolve script/exe location
    let scriptPathFound = null
    if (!app.isPackaged) {
      // Development: prefer local .py scripts, then local exe fallback
      const candidates = []
      if (scriptPath) candidates.push(scriptPath)
      candidates.push(path.join(__dirname, '..', 'src', 'sort_labels_pdf_v4_fixed.py'))
      candidates.push(path.join(__dirname, '..', 'sort_labels_pdf_v4_fixed.py'))
      candidates.push(path.join(__dirname, '..', 'src', 'sort_labels_pdf_v4.py')) // fallback name
      candidates.push(path.join(__dirname, '..', 'sort_labels_pdf_v4.py'))
      candidates.push(path.join(__dirname, 'bin', 'sort_labels_pdf_v4_fixed.exe'))
      for (const p of candidates) {
        try { await fs.stat(p); scriptPathFound = p; break } catch (_) {}
      }
      if (!scriptPathFound) {
        const errMsg = 'Python script not found in development. Please ensure the .py exists under src/ or provide scriptPath.'
        console.error('[MAIN] py:sort -', errMsg)
        throw new Error(errMsg)
      }
    } else {
      // Packaged: use the bundled exe located in resources/bin
      const exeName = process.platform === 'win32' ? 'sort_labels_pdf_v4_fixed.exe' : 'sort_labels_pdf_v4_fixed'
      const exeInResources = path.join(process.resourcesPath, 'bin', exeName)
      try {
        await fs.stat(exeInResources)
        scriptPathFound = exeInResources
      } catch (_) {
        const tried = [exeInResources, scriptPath || '(no scriptPath provided)'].join('\n')
        const errMsg = `Bundled Python helper not found. Tried:\n${tried}`
        console.error('[MAIN] py:sort -', errMsg)
        throw new Error(errMsg)
      }
    }

  // Use a safe default output directory when caller doesn't provide one.
  // Prefer user's Documents, then app userData, then CWD.
  const defaultOutDir = (outDir && String(outDir).trim()) || app.getPath('documents') || app.getPath('userData') || process.cwd()
  const outPath = path.resolve(defaultOutDir, outName || `out_${Date.now()}.pdf`)

    // build option arguments (exclude the script path itself)
    const opts = []
    if (platform === 'tiktok') opts.push('--tiktok', String(pdfPath))
    else opts.push('--shopee', String(pdfPath))
    if (Number.isFinite(Number(nPerSheet))) opts.push('--impose-n-per-sheet', String(nPerSheet))
    if (cutPlan) opts.push('--cut-plan', String(cutPlan))
    if (tailMode) opts.push('--tail-mode', String(tailMode))
    opts.push('--out', outPath)

    const scriptToRun = scriptPathFound || getPyScriptPath()
    // if script is exe -> spawn directly; else spawn python with script path
    const isExe = String(scriptToRun).toLowerCase().endsWith('.exe') || (!String(scriptToRun).toLowerCase().endsWith('.py') && process.platform !== 'win32' && fs.stat ? true : false)

  console.log('[MAIN] spawning:', isExe ? scriptToRun : (pythonPath || (process.platform === 'win32' ? 'py' : 'python3')), isExe ? opts.join(' ') : [scriptToRun, ...opts].join(' '))
  console.log('[MAIN] resolved scriptToRun=', scriptToRun, 'isExe=', isExe, 'outPath=', outPath)

    return await new Promise((resolve, reject) => {
      let child
      if (isExe) {
        // exe expects options directly
        child = spawn(scriptToRun, opts, { windowsHide: true })
      } else {
        const pyCmd = pythonPath || (process.platform === 'win32' ? 'py' : 'python3')
        child = spawn(pyCmd, [scriptToRun, ...opts], { windowsHide: true })
      }
      let stdout = '', stderr = ''
      child.stdout.on('data', d => { stdout += d.toString() })
      child.stderr.on('data', d => { stderr += d.toString() })
      child.on('close', code => {
        if (code === 0) resolve({ ok: true, outPath, stdout })
        else reject(new Error(stderr || stdout || `exit ${code}`))
      })
      child.on('error', err => reject(new Error(String(err))))
    })
  } catch (err) {
    console.error('[MAIN] py:sort handler error', err && (err.stack || err.message || err))
    throw err
  }
})

function sort_pdf_v3_collect_indices(pdf_path, platform) {
  const { extract_pages_text, tiktok_extract_panels, shopee_extract_order, split_family_variant_leftmost } = require('./pdf_sort_helpers')
  const { PdfReader } = require('pdfjs-dist/es5/build/pdf')

  let pages_text, reader
  ;[pages_text, reader] = extract_pages_text(pdf_path)

  const groups = new Map()            // group_id -> list of page indices
  const group_rows = new Map()        // group_id -> list of (is_mixed, key_sku) from pages
  // group_meta will be computed AFTER we aggregated per-group
  const family_counts = new Map()      // will be family -> number of GROUPs (non-mixed)
  const variant_counts = new Map()     // will be (family,variant) -> number of GROUPs (non-mixed)

  for (const [idx, txt] of pages_text) {
    let group_id, is_mixed, key_sku
    if (platform === "tiktok") {
      const panels = tiktok_extract_panels(txt)
      if (!panels) {
        group_id = `page_${idx}`
        is_mixed = 0
        key_sku = ""
      } else {
        const order_id = panels[0]["order_id"]
        group_id = order_id
        is_mixed = 1
        key_sku = panels[0]["seller_skus"][0][0] || ""
      }
    } else {
      const info = shopee_extract_order(txt)
      group_id = info["order_id"] || `page_${idx}`
      is_mixed = info["total_items"] > 2 ? 1 : 0
      key_sku = info["lines"][0] || ""
    }

    if (!groups.has(group_id)) {
      groups.set(group_id, [])
      group_rows.set(group_id, [])
    }
    groups.get(group_id).push(idx)
    group_rows.get(group_id).push([is_mixed, key_sku])
  }

  // Now compute one meta per group (representative)
  const group_meta = new Map()
  for (const [gid, rows] of group_rows) {
    // group-level is_mixed = OR of page is_mixed
    const is_mixed_group = rows.some(r => r[0]) ? 1 : 0
    // representative key_sku: first non-empty key_sku in group's pages, else empty
    let rep_sku = ""
    for (const [, sku] of rows) {
      if (sku && sku.trim()) {
        rep_sku = sku
        break
      }
    }

    const [fam_raw, var_raw, fam_key, var_key] = split_family_variant_leftmost(rep_sku || "")
    group_meta.set(gid, {
      is_mixed: is_mixed_group,
      fam_key: fam_key,
      var_key: var_key,
      fam_raw: fam_raw,
      var_raw: var_raw,
    })
  }

  // Count families/variants per GROUP (only non-mixed groups count)
  for (const [gid, meta] of group_meta) {
    if (meta.is_mixed === 0) {
      family_counts.set(meta.fam_key, (family_counts.get(meta.fam_key) || 0) + 1)
      variant_counts.set(`${meta.fam_key}|${meta.var_key}`, (variant_counts.get(`${meta.fam_key}|${meta.var_key}`) || 0) + 1)
    }
  }

  // sort key using group-level counts
  function sort_key(gid) {
    const meta = group_meta.get(gid)
    return [
      meta.is_mixed,                                // single (0) first then mixed (1)
      -(family_counts.get(meta.fam_key) || 0),         // family with more groups go earlier
      meta.fam_key,
      -(variant_counts.get(`${meta.fam_key}|${meta.var_key}`) || 0),
      meta.var_key,
    ]
  }

  const sorted_gids = Array.from(groups.keys()).sort((a, b) => {
    const ka = sort_key(a)
    const kb = sort_key(b)
    for (let i = 0; i < ka.length; i++) {
      if (ka[i] !== kb[i]) return ka[i] - kb[i]
    }
    return 0
  })

  const sorted_page_indices = []
  for (const gid of sorted_gids) {
    sorted_page_indices.push(...groups.get(gid))
  }

  return [sorted_page_indices, reader]
}

// build configuration
app.setName("LabelSorter")
app.setVersion("1.0.0")

const isPackaged = app.isPackaged
const isWin = process.platform === "win32"

// define extra file copy for build
const extraResources = [
  { from: "electron/bin/", to: "bin", filter: ["**/*"] }
]

// for development, copy resources from node_modules/.bin
// NOTE: this extraction is optional in dev. Some environments do not have
// the expected 7z binary under node_modules/.bin; guard the extraction so
// the app won't crash when those files are missing.
if (!isPackaged) {
  const { execSync } = require('child_process')
  const path7z = require('path').join(__dirname, 'node_modules', '.bin', '7z')
  const pathWin = require('path').join(__dirname, 'node_modules', '.bin', 'win32', '7z.exe')
  const src = isWin ? pathWin : path7z
  const packedDll = path.join(__dirname, 'electron', 'bin', '7z.dll')
  const packedExe = path.join(__dirname, 'electron', 'bin', '7z.exe')

  try {
    if (fsSync.existsSync(src) && fsSync.existsSync(packedDll)) {
      try {
        execSync(`"${src}" x -y "${packedDll}"`, { stdio: 'inherit' })
      } catch (e) {
        console.warn('[DEV] 7z extract dll failed, continuing:', e && e.message)
      }
      try {
        execSync(`"${src}" x -y "${packedExe}"`, { stdio: 'inherit' })
      } catch (e) {
        console.warn('[DEV] 7z extract exe failed, continuing:', e && e.message)
      }
      extraResources.push(
        { from: "electron/bin/7z.dll", to: "bin", filter: ["**/*"] },
        { from: "electron/bin/7z.exe", to: "bin", filter: ["**/*"] }
      )
    } else {
      console.info('[DEV] 7z binary or packaged files missing; skipping 7z extraction. src=', src, 'packedDll=', packedDll)
    }
  } catch (err) {
    console.warn('[DEV] error while attempting 7z extraction, continuing:', err && err.message)
  }
}

// for development, enable source maps in renderer
if (isDev) {
  app.commandLine.appendSwitch('enable-logging')
  app.commandLine.appendSwitch('v', '1')
  app.commandLine.appendSwitch('remote-debugging-port', '9222')
  app.commandLine.appendSwitch('disable-features', 'OutOfBlinkCors')
  app.commandLine.appendSwitch('allow-insecure-localhost')
  app.commandLine.appendSwitch('unsafely-treat-insecure-origin-as-secure', 'http://localhost:3000')
}

// configure build
app.setPath("userData", path.join(app.getPath("userData"), "LabelSorter"))
app.setPath("temp", path.join(app.getPath("temp"), "LabelSorter"))

app.on('ready', () => {
  // register extra file copy for build
  app.setAppUserModelId("com.example.LabelSorter")
  app.setAsDefaultProtocolClient("labelsorter")
  app.commandLine.appendSwitch("--enable-logging")
  app.commandLine.appendSwitch("--v", "1")
  app.commandLine.appendSwitch("--no-sandbox")
  app.commandLine.appendSwitch("--disable-setuid-sandbox")
  app.commandLine.appendSwitch("--disable-features", "OutOfBlinkCors")
  app.commandLine.appendSwitch("--allow-insecure-localhost")
  app.commandLine.appendSwitch("--unsafely-treat-insecure-origin-as-secure", "http://localhost:3000")
  app.commandLine.appendSwitch("--remote-debugging-port", "9222")

  // set user data and temp paths
  app.setPath("userData", path.join(app.getPath("userData"), "LabelSorter"))
  app.setPath("temp", path.join(app.getPath("temp"), "LabelSorter"))

  // create main window
  createWindow()
  // create system tray
  try { createTray() } catch(e) { /* ignore */ }
})

// clean up temp folder on exit
app.on('before-quit', async () => {
  try {
    const tempPath = app.getPath("temp")
    const labelSorterTempPath = path.join(tempPath, "LabelSorter")
    await fs.rm(labelSorterTempPath, { recursive: true, force: true })
  } catch (e) {
    console.error('[MAIN] before-quit error:', e)
  }
})

// handle unhandled rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('[MAIN] unhandledRejection at:', promise, 'reason:', reason)
})

// handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('[MAIN] uncaughtException:', error)
})

// expose app and path modules to renderer
app.on('web-contents-created', (event, contents) => {
  contents.on('did-frame-finish-load', () => {
    // Inject a safe, serializable snapshot only (no require() calls) so this
    // won't fail when contextIsolation is enabled and nodeIntegration is off.
    const injected = {
      app: {
        name: app.getName(),
        version: app.getVersion(),
        isPackaged: isPackaged
      },
      process: {
        platform: process.platform
      },
      __dirname: __dirname
    }
    try {
      contents.executeJavaScript(`window.__ELECTRON_SNAPSHOT = ${JSON.stringify(injected)}`)
    } catch (e) {
      console.warn('[MAIN] failed to inject electron snapshot to renderer:', e && e.message)
    }
  })
  // forward renderer console messages to main process log for easier debugging
  try {
    contents.on('console-message', (_event, level, message, line, sourceId) => {
      try { console.log('[RENDERER CONSOLE]', { level, line, sourceId, message }) } catch (e) {}
    })
  } catch (e) {}
  // capture renderer crashes or terminations
  try {
    contents.on('render-process-gone', (event, details) => {
      console.error('[RENDERER] render-process-gone:', details)
    })
    contents.on('gpu-process-crashed', (event, killed) => {
      console.error('[RENDERER] gpu-process-crashed, killed=', killed)
    })
  } catch (e) {}
})
