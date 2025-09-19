const { app, BrowserWindow, ipcMain, dialog } = require('electron')
const { spawn } = require('node:child_process')
const path = require('node:path')
const fs = require('node:fs/promises')
const crypto = require('node:crypto')
const { PDFDocument, StandardFonts, rgb } = require('pdf-lib')

const isDev = !!process.env.VITE_DEV_SERVER_URL
let win = null

console.log('[MAIN] starting main.js, __dirname=', __dirname)

process.on('uncaughtException', (err) => {
  console.error('[MAIN uncaughtException]', err && (err.stack || err.message || err))
})
process.on('unhandledRejection', (err) => {
  console.error('[MAIN unhandledRejection]', err && (err.stack || err.message || err))
})

async function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 860,
    backgroundColor: '#0b0f1a',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  })
  if (isDev) {
    await win.loadURL(process.env.VITE_DEV_SERVER_URL)
    win.webContents.openDevTools({ mode: 'detach' })
  } else {
    await win.loadFile(path.join(__dirname, '../dist/index.html'))
  }
  win.once('ready-to-show', () => win && win.show())
}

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

// Helper lấy đường dẫn script Python (DEV: src/, PROD: resources)
function getPyScriptPath() {
  const isDev = !app.isPackaged
  if (isDev) return path.join(__dirname, '..', 'src', 'sort_labels_pdf_v4_fixed.py')
  return path.join(process.resourcesPath, 'sort_labels_pdf_v4_fixed.py')
}

console.log('[MAIN] registering py:sort handler, python script path (dev):', getPyScriptPath())

// IPC handler: chạy script Python theo payload từ renderer
ipcMain.handle('py:sort', async (_evt, payload = {}) => {
  console.log('[MAIN] py:sort invoked payload=', payload)
  try {
    const {
      platform, pdfPath, outDir, outName, nPerSheet, cutPlan, tailMode,
      pythonPath, scriptPath
    } = payload

    const py = pythonPath || (process.platform === 'win32' ? 'py' : 'python3')
    const script = scriptPath || getPyScriptPath()
    const outPath = path.join(outDir || process.cwd(), outName || `out_${Date.now()}.pdf`)

    const args = [script]
    if (platform === 'tiktok') args.push('--tiktok', String(pdfPath))
    else args.push('--shopee', String(pdfPath))
    if (Number.isFinite(Number(nPerSheet))) args.push('--impose-n-per-sheet', String(nPerSheet))
    if (cutPlan) args.push('--cut-plan', String(cutPlan))
    if (tailMode) args.push('--tail-mode', String(tailMode))
    args.push('--out', outPath)

    return await new Promise((resolve, reject) => {
      const child = spawn(py, args, { windowsHide: true })
      let stdout = '', stderr = ''
      child.stdout.on('data', d => { stdout += d.toString() })
      child.stderr.on('data', d => { stderr += d.toString() })
      child.on('close', code => {
        if (code === 0) resolve({ ok: true, outPath, stdout })
        else reject(new Error(stderr || stdout || `python exit ${code}`))
      })
      child.on('error', err => reject(new Error(String(err))))
    })
  } catch (err) {
    console.error('[MAIN] py:sort handler error', err && (err.stack || err.message || err))
    throw err
  }
})
