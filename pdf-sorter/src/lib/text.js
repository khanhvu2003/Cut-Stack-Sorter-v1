import pdfjs from './pdfjs'

// normalize unicode / NBSP
function normUnicode(s=''){
  try { return (s||'').normalize('NFKC').replace(/\u00A0/g,' ').replace(/\r/g,' ').replace(/\t/g,' ').trim() }
  catch(e){ return String(s||'').replace(/\u00A0/g,' ').trim() }
}

function sortItemsByReadingOrder(items) {
  // Chia trang thành dải ngang (strips) ~12 units
  const stripHeight = 12
  const strips = new Map()
  
  items.forEach(item => {
    const stripIdx = Math.floor(item.y / stripHeight)
    if (!strips.has(stripIdx)) strips.set(stripIdx, [])
    strips.get(stripIdx).push(item)
  })

  // Sort strips top->down, items left->right
  const sortedItems = []
  Array.from(strips.keys())
    .sort((a,b) => b - a)
    .forEach(idx => {
      const stripItems = strips.get(idx)
      stripItems.sort((a,b) => a.x - b.x)
      sortedItems.push(...stripItems)
    })

  return sortedItems
}

export async function readDoc(uint8) {
  const loadingTask = pdfjs.getDocument({ data: uint8 })
  const pdf = await loadingTask.promise
  try {
    const numPages = pdf.numPages || 0
    const pages = []
    for (let p = 1; p <= numPages; p++) {
      const page = await pdf.getPage(p)
      const content = await page.getTextContent()
      const itemsRaw = content.items || []

      // Map items with x/y from transform (pdf.js transform: [a,b,c,d,e,f] -> e=x, f=y)
      const items = itemsRaw.map(it => {
        const tr = it.transform || []
        const x = (tr[4] != null) ? tr[4] : 0
        const y = (tr[5] != null) ? tr[5] : 0
        const h = (typeof tr[3] === 'number' && isFinite(tr[3])) ? Math.abs(tr[3]) : (it.height || it.fontSize || 12)
        return { str: normUnicode(it.str || ''), x, y, h, raw: it }
      })

      // sort by visual position: y desc (top->down), x asc (left->right)
      items.sort((A,B)=>{
        if (Math.abs(B.y - A.y) > 1) return B.y - A.y
        return A.x - B.x
      })

      // group into lines by y threshold
      const lines = []
      let curLine = null
      for (const it of items){
        if (!curLine) {
          curLine = { y: it.y, items: [it] }
          lines.push(curLine)
          continue
        }
        // threshold 4 units (tune nếu cần)
        if (Math.abs(it.y - curLine.y) > 4) {
          curLine = { y: it.y, items: [it] }
          lines.push(curLine)
        } else {
          curLine.items.push(it)
        }
      }

      // assemble line text (items already roughly x-sorted)
      const lineStrs = lines.map(l => l.items.map(i => i.str).filter(Boolean).join(' ').replace(/\s+/g,' ').trim())
      const pageText = lineStrs.join('\n')

      // Thay đổi cách sắp xếp items
      const sortedItems = sortItemsByReadingOrder(items)
      
      // Join text theo reading order
      const text = sortedItems
        .map(it => it.str)
        .join(' ')
        .replace(/\s+/g, ' ')
      
      pages.push({ 
        text,
        items: sortedItems,
        originalItems: items 
      })
      // cleanup page resources
      try { page.cleanup && await page.cleanup() } catch(_) {}
    }
    // Thêm vào App.jsx trước khi gọi sortV4
    console.log('First page text:', {
      text: pages[0].text.substring(0, 500),
      items: pages[0].items.length
    })
    return { pages, numPages }
  } finally {
    try { await pdf.cleanup() } catch(_) {}
    try { await loadingTask.destroy() } catch(_) {}
  }
}
