import type {
  FulfillmentStatus,
  Order,
  OrderDisplayStatus,
  OrderFilter,
  PaymentStatus,
  ProductionStatus,
} from '@/types'

/**
 * 订单在服务端分别保存 paymentStatus / productionStatus / fulfillmentStatus 三个独立字段，
 * 这里只负责把它们「合成」成顾客容易理解的一个展示状态，不写回数据层。
 */
export function getOrderDisplayStatus(order: Order): OrderDisplayStatus {
  const { paymentStatus, productionStatus, fulfillmentStatus, channel, cancelReason } = order

  if (paymentStatus === 'refunding') {
    return {
      code: 'refunding',
      label: '退款处理中',
      tone: 'info',
      description: '支付款项在订单关闭后到账，退款正在处理中。',
      filterGroup: 'cancelled',
    }
  }

  if (fulfillmentStatus === 'cancelled' || paymentStatus === 'refunded') {
    const detail =
      paymentStatus === 'refunded'
        ? '订单已关闭，支付款项已退回。'
        : cancelReason === 'expired'
          ? '订单超时未支付，已自动取消并释放预占名额与库存。'
          : '订单已取消，所选时段与商品库存预占已释放，不会产生扣款。'
    return {
      code: 'cancelled',
      label: '已取消',
      tone: 'muted',
      description: detail,
      filterGroup: 'cancelled',
    }
  }

  if (paymentStatus === 'unpaid') {
    return {
      code: 'unpaid',
      label: '待支付',
      tone: 'warn',
      description: '订单已提交，尚未支付；请在预占到期前完成支付，超时未支付将自动取消并释放预占。',
      filterGroup: 'unpaid',
    }
  }

  if (fulfillmentStatus === 'completed') {
    return {
      code: 'completed',
      label: '已完成',
      tone: 'success',
      description: '这份心意已经送达，感谢你选择素屿·暖焙。',
      filterGroup: 'completed',
    }
  }

  if (fulfillmentStatus === 'shipped') {
    return {
      code: 'shipped',
      label: '已发货',
      tone: 'accent',
      description: '包裹已交给快递，物流信息以订单中的记录为准。',
      filterGroup: 'active',
    }
  }

  if (fulfillmentStatus === 'out_for_delivery') {
    return {
      code: 'delivering',
      label: '配送中',
      tone: 'accent',
      description: '西安同城配送进行中，请留意预约时段与联系人信息。',
      filterGroup: 'active',
    }
  }

  if (fulfillmentStatus === 'ready_for_pickup') {
    return {
      code: 'pickup',
      label: '待自取',
      tone: 'info',
      description: '商品已准备好，请在预约时段到店自取。',
      filterGroup: 'active',
    }
  }

  if (productionStatus === 'in_progress') {
    return {
      code: 'preparing',
      label: '制作中',
      tone: 'accent',
      description: '烘焙师正在按预约时段备货制作，请耐心等待。',
      filterGroup: 'active',
    }
  }

  if (productionStatus === 'pending') {
    return {
      code: 'paid_pending',
      label: '已支付 · 待制作',
      tone: 'info',
      description: '支付已完成，订单等待进入备货与制作排期。',
      filterGroup: 'active',
    }
  }

  if (productionStatus === 'ready') {
    return {
      code: 'ready_to_ship',
      label: channel === 'express' ? '待发货' : '待履约',
      tone: 'info',
      description:
        channel === 'express'
          ? '常温好物已打包完成，等待在预计发货日寄出。'
          : '商品已备好，等待按预约时段履约。',
      filterGroup: 'active',
    }
  }

  return {
    code: 'paid_pending',
    label: '已支付',
    tone: 'info',
    description: '支付已完成，订单正在安排中。',
    filterGroup: 'active',
  }
}

export function matchesOrderFilter(order: Order, filter: OrderFilter): boolean {
  if (filter === 'all') return true
  return getOrderDisplayStatus(order).filterGroup === filter
}

export interface OrderFilterOption {
  value: OrderFilter
  label: string
}

export const ORDER_FILTER_OPTIONS: OrderFilterOption[] = [
  { value: 'all', label: '全部订单' },
  { value: 'unpaid', label: '待支付' },
  { value: 'active', label: '进行中' },
  { value: 'completed', label: '已完成' },
  { value: 'cancelled', label: '已取消' },
]

/* ------------------------- 三个独立字段的顾客易懂文案 ------------------------- */

export function getPaymentLabel(status: PaymentStatus): string {
  switch (status) {
    case 'unpaid':
      return '待支付'
    case 'paid':
      return '已支付'
    case 'refunding':
      return '退款处理中'
    case 'refunded':
      return '已退款'
  }
}

export function getProductionLabel(status: ProductionStatus): string {
  switch (status) {
    case 'pending':
      return '待排期'
    case 'in_progress':
      return '制作中'
    case 'ready':
      return '已备好'
    case 'cancelled':
      return '已取消'
    case 'not_applicable':
      return '无需制作'
  }
}

export function getFulfillmentLabel(status: FulfillmentStatus): string {
  switch (status) {
    case 'unfulfilled':
      return '待履约'
    case 'ready_for_pickup':
      return '待自取'
    case 'out_for_delivery':
      return '配送中'
    case 'shipped':
      return '已发货'
    case 'completed':
      return '已完成'
    case 'cancelled':
      return '已取消'
  }
}

export function canPayOrder(order: Order): boolean {
  return (
    order.paymentStatus === 'unpaid' &&
    order.fulfillmentStatus !== 'cancelled' &&
    order.productionStatus !== 'cancelled'
  )
}

export function canCancelOrder(order: Order): boolean {
  return (
    order.paymentStatus === 'unpaid' &&
    order.fulfillmentStatus !== 'cancelled' &&
    order.productionStatus !== 'cancelled'
  )
}

/** 未支付订单是否已超过预占到期时间（仅用于前端提示，最终状态以服务端为准） */
export function isReservationExpired(order: Order, now: number = Date.now()): boolean {
  if (!order.reservationExpiresAt) return false
  const expiresAt = Date.parse(order.reservationExpiresAt)
  return !Number.isNaN(expiresAt) && expiresAt <= now
}
