// src/lib/detect.js
import { readDoc } from './text'   // hàm đọc text bằng pdf.js bạn đã có

export async function detectPlatform(bytes, filename = '') {
  const n = (filename || '').toLowerCase()
  if (n.includes('tiktok')) return 'tiktok'
  if (n.includes('shopee')) return 'shopee'

  // fallback: đọc text trang để đoán
  try {
    const { text } = await readDoc(bytes.slice()) // slice() tránh detached buffer
    const s = (text || '').toLowerCase()
    if (s.includes('tiktok shop')) return 'tiktok'
    if (s.includes('shopee') || s.includes('spx')) return 'shopee'
  } catch (_) {}

  return 'tiktok' // mặc định
}
