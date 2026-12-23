import { orderService } from './orderService'
import { clearAppStorage } from './storage'

/**
 * 演示数据重置：清除通道、购物袋、结算草稿与订单，并重新生成预置演示订单。
 * 页面 / Store 的内存状态需要同时调用各自的 reset 方法。
 */
export const demoService = {
  async resetAll(): Promise<void> {
    clearAppStorage()
    await orderService.resetDemoData()
  },
}
