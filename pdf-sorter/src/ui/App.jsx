import React, { useEffect, useState, useMemo } from 'react'
import ProgressButton from './ProgressButton.jsx'
import Toggle from './Toggle.jsx'
import { Toaster } from 'sonner'
import { readDoc } from '../lib/text'
import { sortV4, computePlanSmart, imposeCutAndStack } from '../lib/v4logic.js'
import { PDFDocument } from 'pdf-lib'
import { findTikTokQtyHighlights, findShopeeQtyHighlights } from '../lib/highlight.js'
import { detectPlatform } from '../lib/detect'
const api = window.api

export default function App() {
  const [platform, setPlatform] = useState('tiktok') // 'tiktok' | 'shopee'
  const [files, setFiles] = useState([]) // array of { path }
  const [outDir, setOutDir] = useState('')
  const [nPerSheet, setNPerSheet] = useState(6)
  const [cutPlan, setCutPlan] = useState('') // required
  const [tailMode, setTailMode] = useState('loose') // 'loose'|'pad'|'strict'
  const [progress, setProgress] = useState(0)
  const [running, setRunning] = useState(false)
  const [message, setMessage] = useState(null)
  const [themeDark, setThemeDark] = useState(true)
  const [bgUrl, setBgUrl] = useState(null)

  useEffect(() => setNPerSheet(platform === 'tiktok' ? 6 : 4), [platform])

  // preview background image from local file input
  const onPickBgImage = (ev) => {
    const f = ev.target.files && ev.target.files[0]
    if (!f) return
    // revoke previous object URL to avoid memory leak
    if (bgUrl) URL.revokeObjectURL(bgUrl)
    const u = URL.createObjectURL(f)
    setBgUrl(u)
  }

  // new: remove bg image
  const removeBgImage = () => {
    if (bgUrl) {
      try { URL.revokeObjectURL(bgUrl) } catch(e){}
      setBgUrl(null)
    }
  }

  // cleanup on unmount
  useEffect(()=>{
    return ()=>{ if (bgUrl) try{ URL.revokeObjectURL(bgUrl) }catch(e){} }
  }, [bgUrl])

  const pickFiles = async () => {
    try {
      const picked = await api.choosePdfFiles?.(10)
      if (picked && picked.length) {
        const newList = [...files]
        picked.forEach(p => {
          if (!newList.find(f => f.path === p)) newList.push({ path: p })
        })
        setFiles(newList)
      }
    } catch (e) { console.error(e) }
  }

  const pickOutDir = async () => {
    try { const p = await api.chooseOutputDir?.(); if (p) setOutDir(p) } catch (e) { console.error(e) }
  }

  const removeFile = (idx) => setFiles(files.filter((_, i) => i !== idx))

  const replaceFile = async (idx) => {
    try {
      const picked = await api.choosePdfFiles?.(1)
      if (picked && picked.length) {
        const copy = [...files]; copy[idx] = { path: picked[0] }; setFiles(copy)
      }
    } catch (e) { console.error(e) }
  }

  // filename generation per spec
  const generateFileName = ({ platform, N, plan, tail }) => {
    const pf = platform === 'tiktok' ? 'tt' : platform === 'shopee' ? 'sp' : platform.slice(0,2)
    const Npart = `${N}u`
    let planPart = (plan || '').replace(/\s+/g,'')
    if (!planPart) planPart = 'auto'
    // normalize detailed plan if contains x or + -> keep, else keep number
    // time yymmddHHM
    const dt = new Date()
    const pad = (n) => String(n).padStart(2,'0')
    const y = String(dt.getFullYear()).slice(2)
    const mm = pad(dt.getMonth()+1)
    const dd = pad(dt.getDate())
    const HH = pad(dt.getHours())
    const MM = pad(dt.getMinutes())
    const time = `${y}${mm}${dd}${HH}${MM}`
    const tailChar = tail === 'pad' ? 'P' : tail === 'strict' ? 'S' : 'L'
    const id = Math.random().toString(36).slice(2,9)
    return `${pf}-${Npart}-${planPart}${tailChar}-${time}-${id}.pdf`
  }

  const validateBeforeRun = () => {
    if (!files.length) { setMessage({ type: 'error', text: 'Chưa có file để sắp xếp' }); return false }
    if (!outDir) { setMessage({ type: 'error', text: 'Chưa chọn thư mục xuất' }); return false }
    if (!cutPlan || !cutPlan.trim()) { setMessage({ type: 'error', text: 'Cut plan bắt buộc' }); return false }
    if (!Number.isInteger(Number(nPerSheet)) || Number(nPerSheet) <= 0) { setMessage({ type: 'error', text: 'Số đơn trên trang không hợp lệ' }); return false }
    return true
  }

  const runAll = async () => {
    if (!validateBeforeRun()) return
    setRunning(true); setProgress(0); setMessage(null)
    for (let i=0;i<files.length;i++){
      const f = files[i]
      try {
        setMessage({ type: 'info', text: `Đang xử lý: ${f.path}` })
        const outName = generateFileName({ platform, N: nPerSheet, plan: cutPlan, tail: tailMode })
        await api.runPySort?.({
          platform,
          pdfPath: f.path,
          outDir,
          outName,
          nPerSheet,
          cutPlan,
          tailMode
        })
        setMessage({ type: 'success', text: `Hoàn tất: ${outDir}\\${outName}` })
      } catch (err) {
        console.error('run error', err)
        setMessage({ type: 'error', text: `Lỗi: ${f.path}: ${err && err.message ? err.message : String(err)}` })
      }
      setProgress(Math.round(((i+1)/files.length)*100))
      await new Promise(r=>setTimeout(r,120))
    }
    setRunning(false)
  }

  // small style helper
  const containerStyle = useMemo(()=>({
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: themeDark ? '#0b0f1a' : '#f4f7fb', // <- use backgroundColor (avoid shorthand)
    color: themeDark ? '#e6eef8' : '#0b1220',
    padding: 20,
    boxSizing: 'border-box',
    fontFamily: 'Segoe UI, Arial',
    backgroundImage: bgUrl ? `url(${bgUrl})` : undefined,
    backgroundSize: 'cover',
    backgroundPosition: 'center'
  }), [themeDark, bgUrl])

  const cardStyle = {
    width: 880, maxWidth: '96%',
    background: themeDark ? 'linear-gradient(180deg,#0f1724, #071025)' : '#fff',
    borderRadius: 16, padding: 28, boxShadow: themeDark ? '0 6px 30px rgba(0,0,0,0.6)' : '0 6px 18px rgba(20,30,60,0.06)'
  }

  const btnBase = {
    borderRadius: 14,
    padding: '14px 20px',   // tăng padding => nút lớn hơn
    border: 'none',
    cursor: 'pointer',
    fontSize: '16px',       // tăng chữ trên nút
    fontWeight: 600,
    minWidth: 140,          // đảm bảo nút không quá nhỏ
    boxShadow: '0 8px 18px rgba(30,40,60,0.14)'
  }

  return (
    <div style={containerStyle}>
      <div style={cardStyle}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:10}}>
          <h1 style={{margin:0,color: themeDark ? '#dbeafe':'#0b1220'}}>Lọc Sắp Xếp Đơn hàng</h1>
          <div style={{display:'flex',gap:8,alignItems:'center'}}>
            <label style={{fontSize:13,opacity:0.85}}>Giao diện</label>
            <select value={themeDark ? 'dark' : 'light'} onChange={e=>setThemeDark(e.target.value==='dark')} style={{padding:6,borderRadius:8}}>
              <option value="dark">Tối</option><option value="light">Sáng</option>
            </select>
          </div>
        </div>

        <div style={{display:'flex',gap:12,alignItems:'center',marginBottom:12}}>
          <div style={{display:'flex',alignItems:'center',gap:8}}>
            <label style={{color: themeDark ? '#cbd5e1' : '#6b7280'}}>Nền tảng</label>
            <select value={platform} onChange={e=>setPlatform(e.target.value)} style={{padding:6,borderRadius:8}}>
              <option value="tiktok">TikTok</option>
              <option value="shopee">Shopee</option>
            </select>
          </div>

          <div style={{display:'flex',alignItems:'center',gap:8}}>
            <label style={{color: themeDark ? '#cbd5e1' : '#6b7280'}}>Số đơn trên trang (N)</label>
            <input type="number" min={1} value={nPerSheet} onChange={e=>setNPerSheet(Number(e.target.value||0))} style={{width:90,padding:6,borderRadius:8}}/>
          </div>

          <div style={{marginLeft:'auto',display:'flex',gap:8}}>
            <button onClick={pickFiles} style={{...btnBase,background:'#2563eb',color:'#fff'}}>Chọn file (tối đa 10)</button>
            <button onClick={pickOutDir} style={{...btnBase,background:'#0ea5a3',color:'#06201f'}}>Chọn thư mục xuất</button>
          </div>
        </div>

        <div style={{display:'flex',gap:12,alignItems:'center',marginBottom:12}}>
          <div style={{flex:1,color: themeDark ? '#9fb0c8' : '#37566b'}}>Thư mục xuất: <strong style={{color: themeDark ? '#e6eef8' : '#0b1220'}}>{outDir || 'chưa chọn'}</strong></div>

          <div style={{display:'flex',alignItems:'center',gap:6}}>
            <label style={{color: themeDark ? '#9fb0c8' : '#37566b'}}>Cắt Gộp Đơn</label>
            <input value={cutPlan} onChange={e=>setCutPlan(e.target.value)} placeholder="vd: 15 là cắt gộp 15 tờ" style={{padding:6,width:180,borderRadius:8}} />
          </div>

          <div style={{display:'flex',alignItems:'center',gap:6}}>
            <label style={{color: themeDark ? '#9fb0c8' : '#37566b'}}>Xử lý trang dư</label>
            <select value={tailMode} onChange={e=>setTailMode(e.target.value)} style={{padding:6,borderRadius:8}}>
              <option value="loose">Để nguyên (L)</option>
              <option value="pad">Bù trắng (P)</option>
            </select>
          </div>
        </div>

        <div style={{minHeight:160,background: themeDark ? '#071023':'#f7fafc',borderRadius:10,padding:12,color: themeDark ? '#cbd5e1':'#0b1220',overflowY:'auto',marginBottom:12}}>
          {files.length === 0 && <div style={{color: themeDark ? '#6b7280':'#94a3b8'}}>Chưa có file. Nhấn "Chọn file" để thêm.</div>}
          {files.map((f, idx)=>(
            <div key={f.path+idx} style={{display:'flex',alignItems:'center',gap:10,padding:'8px 6px',borderBottom:'1px solid rgba(255,255,255,0.03)'}}>
              <div style={{flex:1,wordBreak:'break-all'}}>{f.path}</div>
              <div style={{display:'flex',gap:8}}>
                <button onClick={()=>replaceFile(idx)} style={{...btnBase,background:'#374151',color:'#fff'}}>Thay file</button>
                <button onClick={()=>removeFile(idx)} style={{...btnBase,background:'#7f1d1d',color:'#fff'}}>Xóa</button>
              </div>
            </div>
          ))}
        </div>

        <div style={{textAlign:'center',marginBottom:12}}>
          <div style={{width:'80%',margin:'0 auto',height:18,background: themeDark ? '#0b1220' : '#e6eef8',borderRadius:12,overflow:'hidden',border:'1px solid rgba(0,0,0,0.06)'}}>
            <div style={{width:`${progress}%`,height:'100%',background:progress===100? '#10b981':'#10b981',transition:'width 300ms ease'}} />
          </div>
          <div style={{marginTop:8,color: themeDark ? '#9fb0c8' : '#475569'}}>{progress}%</div>
        </div>

        <div style={{display:'flex',gap:12,justifyContent:'center',marginTop:6}}>
          <button
            onClick={runAll}
            disabled={running}
            style={{
              ...btnBase,
              background: '#2563eb',
              color: '#fff',
              padding: '14px 28px',   // lớn hơn nữa cho nút chính
              borderRadius: 16
            }}>
            {running ? 'Đang chạy...' : 'Sắp xếp PDF'}
          </button>
          <button onClick={()=>{setFiles([]);setProgress(0);setMessage(null)}} style={{...btnBase,background:'#e2e8f0'}}>Xóa toàn bộ</button>
        </div>

        <div style={{marginTop:12,display:'flex',alignItems:'center',gap:12}}>
          <div>
            <label style={{fontSize:13,color:'#ffb4b4'}}>Lưu ý:</label>
            <div style={{color: themeDark ? '#ffb4b4' : '#7f1d1d', fontSize:13}}>
              {'> '}150 đơn → cắt gộp từ 15 tờ/lần trở lên (tối ưu tốc độ).<br/>
              {'≤ '}150 đơn → cắt gộp dưới 15 tờ/lần (dễ kiểm soát).
            </div>
          </div>

          <div style={{marginLeft:'auto',display:'flex',alignItems:'center',gap:8}}>
            <label style={{fontSize:13}}>Ảnh nền:</label>
            <input type="file" accept="image/*" onChange={onPickBgImage} style={{borderRadius:8}}/>
            {bgUrl && <button onClick={removeBgImage} style={{...btnBase, marginLeft:8, background:'#ef4444', color:'#fff'}}>Xóa ảnh nền</button>}
          </div>
        </div>

        {message && (
          <div style={{marginTop:12,padding:10,borderRadius:8,background: message.type === 'error' ? '#381010' : '#08331a',color: message.type === 'error' ? '#ffb4b4' : '#cfead6'}}>
            {message.text}
          </div>
        )}

      </div>
    </div>
  )
}
