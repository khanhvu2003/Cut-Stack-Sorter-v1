import * as pdfjs from 'pdfjs-dist'
// Vite cần ?url để nhận về string URL, không dùng ?worker&url
// Một số version của pdfjs-dist không có file .min.mjs; dùng .min.js?url thay vì .min.mjs?url
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.js?url'
// (nếu máy bạn không có file .min.mjs thì đổi sang:
//   'pdfjs-dist/build/pdf.worker.mjs?url'
//   hoặc  'pdfjs-dist/build/pdf.worker.min.js?url'  tùy version)

pdfjs.GlobalWorkerOptions.workerSrc = workerSrc
export default pdfjs
