
function isNumber(s){ return /^\d+$/.test((s||'').trim()) }
export function findTikTokQtyHighlights(doc){
  const byPage = {}
  for (let i=0;i<doc.pages.length;i++){
    const items = doc.pages[i].items
    const qtyXs = items.filter(it=>/\bQty\b/i.test(it.str)).map(it=>it.x)
    if (!qtyXs.length) continue
    const xCounts = new Map()
    for(const x of qtyXs){ const k = Math.round(x); xCounts.set(k, (xCounts.get(k)||0)+1) }
    const modeX = [...xCounts.entries()].sort((a,b)=>b[1]-a[1])[0][0]
    const band = 12
    const nums = items.filter(it=> isNumber(it.str) && Math.abs(it.x - modeX) <= band )
  for (const n of nums){ const val = parseInt(n.str,10); if (val>1){ (byPage[i] ||= []).push({ pageIndex:i, x:n.x, y:n.y, size: Math.max(10, n.h || 0), value: val }) } }
  }
  return byPage
}
export function findShopeeQtyHighlights(doc){
  const byPage = {}
  const tolY = 2
  for (let i=0;i<doc.pages.length;i++){
    const items = [...doc.pages[i].items].sort((a,b)=> a.y===b.y? a.x-b.x : b.y-a.y)
    const lines = []
    for (const it of items){
      let line = lines.find(L=> Math.abs(L[0].y - it.y) <= tolY)
      if (!line){ line=[]; lines.push(line) }
      line.push(it)
    }
    for (const L of lines){
      L.sort((a,b)=> a.x-b.x)
      const lineText = L.map(t=>t.str).join(' ').trim()
      const m = lineText.match(/(?:SL\s*[:：]?\s*(\d+)|[x×]\s*(\d+))\s*$/i)
      const val = m? parseInt((m[1]||m[2]),10) : 0
      if (val>1){
        const cand = [...L].reverse().find(t=> isNumber(t.str) && parseInt(t.str,10)===val )
  if (cand){ (byPage[i] ||= []).push({ pageIndex:i, x:cand.x, y:cand.y, size: Math.max(10,cand.h || 0), value: val }) }
      }
    }
  }
  return byPage
}
