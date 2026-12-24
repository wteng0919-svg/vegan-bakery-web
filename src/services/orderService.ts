import { SHOW_DEV_TOOLS } from '@/config/runtime'
import type { CheckoutDraft, Order } from '@/types'
import { authService } from './authService'
import { ServiceError } from './errors'

function orderPath(orderNo: string, suffix = ''): string {
  return `/orders/${encodeURIComponent(orderNo)}${suffix}`
}

/**
 * 订单服务：全部调用后端订单接口并携带访客 Bearer 令牌。
 * 订单仅存在服务端，不在 localStorage 保存或回退本地数据。
 */
export const orderService = {
  /** 创建订单（后端重新校验并按数据库规则预占容量/库存，支持 clientRequestId 幂等） */
  async create(draft: CheckoutDraft): Promise<Order> {
    return authService.authorizedRequest<Order>('/orders', {
      method: 'POST',
      body: draft,
    })
  },

  /** 当前访客的订单列表（按创建时间倒序） */
  async list(): Promise<Order[]> {
    const orders = await authService.authorizedRequest<Order[]>('/orders')
    if (!Array.isArray(orders)) {
      throw new ServiceError('UNKNOWN', '订单列表数据格式异常，请稍后再试')
    }
    return orders
  },

  /** 当前访客的单个订单详情 */
  async get(orderNo: string): Promise<Order> {
    return authService.authorizedRequest<Order>(orderPath(orderNo))
  },

  /** 取消本人待支付订单并释放预占 */
  async cancel(orderNo: string): Promise<Order> {
    return authService.authorizedRequest<Order>(orderPath(orderNo, '/cancel'), {
      method: 'POST',
    })
  },

  /** 开发/测试环境模拟支付；生产构建不显示入口，也不请求该接口 */
  async demoPay(orderNo: string): Promise<Order> {
    if (!SHOW_DEV_TOOLS) {
      throw new ServiceError('FORBIDDEN', '模拟支付仅在开发环境可用', { field: 'payment' })
    }
    return authService.authorizedRequest<Order>(orderPath(orderNo, '/demo-pay'), {
      method: 'POST',
    })
  },
}
