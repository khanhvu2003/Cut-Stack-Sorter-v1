/**
 * v4logic.js
 * Port logic "sort_labels_pdf_v4_fixed.py" -> sortV4 + computePlanSmart + imposeCutAndStack
 */
const reOrderId = /Order\s*ID\s*:\s*(\d+)/ig

function normText(s=''){
  return String(s || '').replace(/\s+/g,' ').trim()
}
function normalizeForGrouping(s=''){
  return String(s || '').toUpperCase().replace(/[ _\-.]/g,'')
}

// TikTok: tách panels dựa trên "Order ID"
function tiktokExtractPanels(txt=''){
  txt = String(txt || '')
  const anchors = []
  for (const m of txt.matchAll(reOrderId)) anchors.push(m.index)
  if (!anchors.length) return []
  anchors.push(txt.length)
  const panels = []
  for (let i=0;i<anchors.length-1;i++){
    const seg = txt.slice(anchors[i], anchors[i+1])
    const mId = seg.match(/Order\s*ID\s*:\s*(\d+)/i)
    const order_id = mId ? mId[1] : `unknown_${i}`
    const mQty = seg.match(/Qty\s*Total\s*:\s*(\d+)/i)
    const qty_total = mQty ? (parseInt(mQty[1],10)||1) : 1

    const skus = []
    // Seller SKU lines: try pattern "Seller SKU\n  SKU_TEXT\n  QTY"
    for (const m of seg.matchAll(/Seller\s*SKU\s*\n\s*([^\n]+)\s*\n\s*(\d+)/ig)){
      const sku = normText(m[1])
      const qty = parseInt(m[2],10)||1
      skus.push([sku,qty])
    }

    // fallback: heuristics scan near Qty if no skus found
    if (!skus.length){
      // try grab tokens between possible headers
      const iHdr = seg.search(/\nQty/i)
      const iFtr = seg.lastIndexOf('Qty Total')
      const region = (iHdr !== -1 && iFtr !== -1 && iFtr>iHdr) ? seg.slice(iHdr+4, iFtr) : ''
      const tokens = region.split('\n').map(t=>normText(t)).filter(Boolean)
      let buf = []
      for (const tok of tokens){
        if (/^\d+$/.test(tok)){
          if (buf.length) skus.push([buf[buf.length-1], parseInt(tok,10)||1])
          buf = []
        } else buf.push(tok)
      }
    }

    panels.push({ order_id, qty_total, seller_skus: skus })
  }
  return panels
}

// Heuristic: trang TikTok có thể là “tiếp diễn” nếu có SKU/Qty nhưng thiếu Order ID
function looksLikeTikTokContinuation(txt=''){
  const s = String(txt||'')
  if (!/Order\s*ID\s*:/i.test(s)) {
    if (/Seller\s*SKU/i.test(s)) return true
    if (/\bQty\b/i.test(s) && /Qty\s*Total/i.test(s)) return true
  }
  return false
}

// Shopee: đơn giản lấy order id, tổng SL, dòng mô tả đầu
function shopeeExtractOrder(txt=''){
  txt = String(txt || '')
  const mId = txt.match(/M[ãa]\s*[đd]ơn\s*h[àa]ng\s*:\s*([A-Z0-9]+)/i)
  const order_id = mId ? mId[1] : null
  const mTotal = txt.match(/T[ôo]ng SL s[ảa]n ph[ẩâ]m\s*:\s*(\d+)/i)
  const total_items = mTotal ? (parseInt(mTotal[1],10)||1) : 1
  const lines = []
  for (const m of txt.matchAll(/\d+\.\s*([\s\S]*?)\s*SL\s*:\s*\d+/ig)) lines.push(normText(m[1]||''))
  return { order_id, total_items, lines }
}

// Heuristic: trang Shopee “tiếp diễn” nếu thiếu mã đơn nhưng có thông tin SL
function looksLikeShopeeContinuation(txt=''){
  const s = String(txt||'')
  if (!/M[ãa]\s*[đd]ơn\s*h[àa]ng\s*:/i.test(s)) {
    if (/\bSL\s*[:：]?\s*\d+/i.test(s)) return true
  }
  return false
}

// family/variant: token left-most chữ+số
function splitFamilyVariantLeftmost(skuText=''){
  const s = normText(String(skuText || '').replaceAll('_',' '))
  if (!s) return { fam_raw:'', var_raw:'', fam_key:'', var_key:'' }
  const m = s.match(/([A-Za-z]+[0-9]+[A-Za-z0-9]*)/)
  let fam_raw='', var_raw=''
  if (m){
    fam_raw = m[1].toUpperCase()
    var_raw = s.slice(m.index + m[1].length).trim().replace(/^[\s\-_]+/,'')
  } else {
    const first = s.split(/\s+/)[0] || ''
    fam_raw = first.replace(/[^A-Za-z0-9]+/g,'').toUpperCase()
    var_raw = s.slice(first.length).trim().replace(/^[\s\-_]+/,'')
  }
  const fam_key = normalizeForGrouping(fam_raw)
  const var_key = normalizeForGrouping(var_raw)
  return { fam_raw, var_raw, fam_key, var_key }
}

// sortV4: nhận doc hoặc pages-array
export function sortV4(input, platform='tiktok'){
  // normalize input -> pages array where each element has .text
  let pages = []
  if (!input) throw new Error('sortV4: pages is undefined (expected object with pages array or array)')
  if (Array.isArray(input)){
    pages = input.map(p => (typeof p === 'string' ? { text: p } : (p || { text: '' })))
  } else if (input && Array.isArray(input.pages)){
    pages = input.pages.map(p => (p && typeof p.text === 'string') ? p : { text: String((p && p.text) || '') })
  } else {
    throw new Error('sortV4: pages is undefined (expected object with pages array, e.g. { pages: [{text: "..."}, ...] })')
  }

  if (!platform || typeof platform !== 'string') throw new Error('sortV4: platform is invalid or missing')

  // Group theo ĐƠN: tích lũy meta theo nhóm và cho phép "tiếp diễn" khi thiếu mã đơn
  const groups = new Map()     // gid -> page indices[]
  const groupRows = new Map()  // gid -> array of { is_mixed, key_sku }
  let lastGid = null

  const pushToGroup = (gid, pageIndex, row) => {
    if (!groups.has(gid)) { groups.set(gid, []); groupRows.set(gid, []) }
    groups.get(gid).push(pageIndex)
    groupRows.get(gid).push(row)
    lastGid = gid
  }

  for (let i=0;i<pages.length;i++){
    const txt = String(pages[i].text || '')
    let gid = null, is_mixed = 0, key_sku = ''
    if (platform === 'tiktok'){
      const panels = tiktokExtractPanels(txt)
      if (panels.length){
        gid = panels[0].order_id || `page_${i}`
        is_mixed = panels.some(p => (p.qty_total||0) > 1) ? 1 : 0
        key_sku = (panels[0].seller_skus && panels[0].seller_skus.length) ? panels[0].seller_skus[0][0] : ''
      } else {
        if (lastGid && looksLikeTikTokContinuation(txt)) gid = lastGid
      }
    } else { // shopee
      const info = shopeeExtractOrder(txt)
      if (info.order_id){
        gid = info.order_id
        is_mixed = (info.total_items || 0) > 2 ? 1 : 0
        key_sku = (info.lines && info.lines.length) ? info.lines[0] : ''
      } else {
        if (lastGid && looksLikeShopeeContinuation(txt)) gid = lastGid
      }
    }
    if (!gid) gid = `page_${i}`
    pushToGroup(gid, i, { is_mixed, key_sku })
  }

  // Tính meta theo NHÓM: OR is_mixed, lấy SKU đầu tiên không rỗng
  const groupMeta = new Map()
  for (const [gid, rows] of groupRows.entries()){
    const isMixedGroup = rows.some(r => r.is_mixed) ? 1 : 0
    const firstSku = (rows.find(r => r.key_sku && r.key_sku.trim()) || {}).key_sku || ''
    const { fam_key, var_key, fam_raw, var_raw } = splitFamilyVariantLeftmost(firstSku || '')
    groupMeta.set(gid, { is_mixed: isMixedGroup, fam_key, var_key, fam_raw, var_raw })
  }

  // Đếm family/variant THEO NHÓM cho các nhóm non-mixed
  const famCnt = new Map()
  const varCnt = new Map()
  for (const [, meta] of groupMeta.entries()){
    if ((meta.is_mixed||0) === 0){
      const fk = meta.fam_key || ''
      const vk = meta.var_key || ''
      famCnt.set(fk, (famCnt.get(fk)||0)+1)
      varCnt.set(`${fk}|||${vk}`, (varCnt.get(`${fk}|||${vk}`)||0)+1)
    }
  }

  // Sắp xếp nhóm: SINGLE trước MIXED; trong SINGLE, ưu tiên family/variant phổ biến hơn
  const ids = Array.from(groups.keys())
  ids.sort((a,b)=>{
    const A = groupMeta.get(a) || {}
    const B = groupMeta.get(b) || {}
    const KA = [ (A.is_mixed||0), -(famCnt.get(A.fam_key||'')||0), (A.fam_key||''), -(varCnt.get(`${A.fam_key||''}|||${A.var_key||''}`)||0), (A.var_key||'') ]
    const KB = [ (B.is_mixed||0), -(famCnt.get(B.fam_key||'')||0), (B.fam_key||''), -(varCnt.get(`${B.fam_key||''}|||${B.var_key||''}`)||0), (B.var_key||'') ]
    for (let i=0;i<KA.length;i++){
      if (KA[i] < KB[i]) return -1
      if (KA[i] > KB[i]) return 1
    }
    return 0
  })

  // Trả về thứ tự trang theo thứ tự nhóm đã sort
  const order = []
  for (const id of ids) order.push(...(groups.get(id)||[]))
  return order
}

// computePlanSmart: giống python version (kTotal = ceil(totalPages / n))
export function computePlanSmart(input, totalPages, n){
  const kTotal = Math.ceil((totalPages||0) / (n||1))
  if (!Number.isFinite(kTotal) || kTotal <= 0) return [20]
  const s = String(input||'').trim()
  if (/^\d+$/.test(s)){
    const m = parseInt(s,10)
    if (!Number.isFinite(m) || m<=0) return [20]
    const q = Math.floor(kTotal / m)
    const r = kTotal % m
    if (q > 10000) return [kTotal]
    return [...Array(q).fill(m), ...(r ? [r] : [])]
  }
  const parts = (s ? s.split(/[ ,;]+/).filter(Boolean).map(x => parseInt(x,10)).filter(x => Number.isFinite(x) && x>0) : [])
  if (!parts.length) return [20]
  const sum = parts.reduce((a,b)=>a+b,0)
  return (sum < kTotal) ? [...parts, (kTotal - sum)] : parts
}

// imposeCutAndStack: same algorithm as python
export function imposeCutAndStack(indices, n, plan, tail='loose'){
  const out = []
  let pos = 0
  const total = (indices || []).length
  for (const k of (plan || [])){
    const need = n * k
    const take = Math.min(need, total - pos)
    let batch = indices.slice(pos, pos + take); pos += take
    if (take < need){
      if (tail === 'pad') batch = batch.concat(Array(need - take).fill(null))
      else { out.push(...batch); break }
    }
    const I = new Array(n * k).fill(null)
    for (let p=0;p<n;p++){
      for (let s=0;s<k;s++){
        const src = p * k + s
        const dst = s * n + p
        I[dst] = batch[src] === undefined ? null : batch[src]
      }
    }
    out.push(...I)
    if (pos >= total) break
  }
  if (pos < total) out.push(...indices.slice(pos))
  return out
}
