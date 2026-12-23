/** 模拟网络 / 后端处理延迟，让加载状态可见；接入 FastAPI 后由真实网络取代 */
export const DELAYS = {
  list: 380,
  detail: 240,
  slots: 320,
  quote: 220,
  create: 520,
  orders: 320,
  orderDetail: 240,
  pay: 680,
  cancel: 460,
} as const

export function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}
