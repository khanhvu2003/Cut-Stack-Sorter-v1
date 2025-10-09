import { sortV4, imposeCutAndStack, computePlanSmart } from '../src/lib/v4logic.js'

function log(title, data){
  console.log('--- '+title+' ---')
  console.log(typeof data === 'object' ? JSON.stringify(data, null, 2) : String(data))
}

// Synthetic TikTok: two 2-page orders. Second page lacks Order ID to test continuation
const pages = [
  { text: 'Order ID: 111\nSeller SKU\nX6 Pro\n1\nQty Total: 1' },
  { text: 'Seller SKU\nX6 Pro\n1\nQty Total: 1' },
  { text: 'Order ID: 222\nSeller SKU\nK2 Max\n1\nQty Total: 1' },
  { text: 'Seller SKU\nK2 Max\n1\nQty Total: 1' },
]

const order = sortV4({ pages }, 'tiktok')
log('order', order)

const plan = computePlanSmart('20', order.length, 2)
log('plan', plan)

const imposed = imposeCutAndStack(order, 2, plan, 'loose')
log('imposed', imposed)
