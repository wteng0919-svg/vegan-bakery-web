import { clearLocalCartAndDrafts } from './storage'

/**
 * 重置本机数据：只清理本机保存的购物袋与结算草稿。
 * 不会清除访客令牌，也不会删除服务端订单。
 * 页面 / Store 的内存状态需要同时调用各自的 reset 方法。
 */
export const demoService = {
  async resetAll(): Promise<void> {
    clearLocalCartAndDrafts()
  },
}
