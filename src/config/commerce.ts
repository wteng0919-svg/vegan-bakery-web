import type { Channel, Fulfillment, ProductCategory } from '@/types'

/* ------------------------------------------------------------------ */
/* 销售通道                                                           */
/* ------------------------------------------------------------------ */

export interface ChannelConfig {
  id: Channel
  label: string
  shortLabel: string
  eyebrow: string
  icon: 'store' | 'truck'
  description: string
  cardNote: string
  fulfillments: Fulfillment[]
  tags: string[]
}

export const DEFAULT_CHANNEL: Channel = 'local'

export const CHANNELS: Record<Channel, ChannelConfig> = {
  local: {
    id: 'local',
    label: '西安鲜作',
    shortLabel: '西安鲜作',
    eyebrow: '西安鲜作通道',
    icon: 'store',
    description: '支持到店自取或西安同城配送，鲜作蛋糕与甜点按预约时段准备。',
    cardNote: '鲜作商品需提前预订，可选西安自取或同城配送。',
    fulfillments: ['pickup', 'local_delivery'],
    tags: ['到店自取', '西安同城配送', '预约制鲜作'],
  },
  express: {
    id: 'express',
    label: '全国寄送',
    shortLabel: '全国寄送',
    eyebrow: '全国寄送通道',
    icon: 'truck',
    description: '全国快递 · 仅寄送适合运输的常温商品；可选预计发货日，不承诺固定到达日。',
    cardNote: '仅上架适合常温运输的烘焙好物，鲜作蛋糕不会进入全国快递订单。',
    fulfillments: ['express'],
    tags: ['全国快递', '仅寄常温好物', '预计发货日'],
  },
}

export const CHANNEL_ORDER: Channel[] = ['local', 'express']

/* ------------------------------------------------------------------ */
/* 履约方式（仅前端展示文案；门店/片区/省份/运费/优惠/规则以后端为准）     */
/* ------------------------------------------------------------------ */

export interface FulfillmentConfig {
  id: Fulfillment
  channel: Channel
  label: string
  shortLabel: string
  icon: 'store' | 'scooter' | 'truck'
  description: string
  scheduleTitle: string
  scheduleHint: string
  submitLabel: string
}

export const FULFILLMENTS: Record<Fulfillment, FulfillmentConfig> = {
  pickup: {
    id: 'pickup',
    channel: 'local',
    label: '到店自取',
    shortLabel: '自取',
    icon: 'store',
    description: '到素屿·暖焙门店，在预约时段取走新鲜手作。',
    scheduleTitle: '选择可取日期与时段',
    scheduleHint: '请按预约时段到店取货；门店营业与店休信息以门店配置为准，可预约时段以服务端返回为准。',
    submitLabel: '提交自取订单',
  },
  local_delivery: {
    id: 'local_delivery',
    channel: 'local',
    label: '西安同城配送',
    shortLabel: '同城配送',
    icon: 'scooter',
    description: '按可用配送片区预约配送日期与时段，配送费以服务端试算为准。',
    scheduleTitle: '选择配送日期与时段',
    scheduleHint: '不同片区的配送费与时段余量以服务端返回为准。',
    submitLabel: '提交配送订单',
  },
  express: {
    id: 'express',
    channel: 'express',
    label: '全国快递',
    shortLabel: '全国快递',
    icon: 'truck',
    description: '全国快递 · 仅寄送适合运输的常温商品。',
    scheduleTitle: '选择预计发货日期',
    scheduleHint: '所选日期为预计发货日，不是到达日期；不承诺固定到达时间。',
    submitLabel: '提交寄送订单',
  },
}

export const FULFILLMENT_ORDER: Fulfillment[] = ['pickup', 'local_delivery', 'express']

export function isFulfillmentAllowed(channel: Channel, fulfillment: Fulfillment): boolean {
  return CHANNELS[channel]?.fulfillments.includes(fulfillment) ?? false
}

/* ------------------------------------------------------------------ */
/* 商品分类兼容文案（仅旧三类数据回退，不参与真实筛选）                  */
/* ------------------------------------------------------------------ */

/**
 * 旧三类分类的兼容展示文案：仅当后端商品没有 categoryName 且分类 ID
 * 恰好是旧三类之一时用于展示回退，不用于筛选，也不会被当成真实分类列表。
 */
export const LEGACY_CATEGORY_LABELS: Record<string, string> = {
  cake: '鲜作蛋糕',
  dessert: '轻盈甜点',
  bakery: '常温烘焙',
}

/** 分类名称优先级：后端 categoryName → 旧三类兼容文案 → 原始分类 ID */
export function getCategoryLabel(
  category: ProductCategory | undefined | null,
  categoryName?: string | null,
): string {
  const backendName = (categoryName ?? '').trim()
  if (backendName) return backendName
  const id = (category ?? '').trim()
  if (!id) return ''
  return LEGACY_CATEGORY_LABELS[id] ?? id
}

export const EXPRESS_SCOPE_TEXT = '全国快递 · 仅寄送适合运输的常温商品'

export const LIMITS = {
  cartMaxLines: 20,
  nameMaxLength: 20,
  phonePattern: /^1[3-9]\d{9}$/,
  localDetailMin: 5,
  localDetailMax: 80,
  expressDetailMin: 5,
  expressDetailMax: 100,
  cityMax: 20,
  districtMax: 20,
  textareaMax: 60,
} as const
