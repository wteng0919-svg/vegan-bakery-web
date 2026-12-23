import type {
  CategoryOption,
  Channel,
  DeliveryRegion,
  Fulfillment,
  ProductCategory,
} from '@/types'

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
/* 履约方式                                                           */
/* ------------------------------------------------------------------ */

export interface FulfillmentConfig {
  id: Fulfillment
  channel: Channel
  label: string
  shortLabel: string
  icon: 'store' | 'scooter' | 'truck'
  description: string
  feeNote: string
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
    description: '到素屿·暖焙 西安演示店，在预约时段取走新鲜手作。',
    feeNote: '免配送费',
    scheduleTitle: '选择可取日期与时段',
    scheduleHint: '请按预约时段到店，门店周一店休（演示）。',
    submitLabel: '提交自取订单',
  },
  local_delivery: {
    id: 'local_delivery',
    channel: 'local',
    label: '西安同城配送',
    shortLabel: '同城配送',
    icon: 'scooter',
    description: '按演示片区预约配送日期与时段，配送费依据 mock 片区规则计算。',
    feeNote: '配送费按演示片区计算',
    scheduleTitle: '选择配送日期与时段',
    scheduleHint: '不同演示片区的配送费与时段余量不同（前端模拟）。',
    submitLabel: '提交配送订单',
  },
  express: {
    id: 'express',
    channel: 'express',
    label: '全国快递',
    shortLabel: '全国快递',
    icon: 'truck',
    description: '全国快递 · 仅寄送适合运输的常温商品。',
    feeNote: '模拟运费 ¥12',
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
/* 价格、运费、满减（所有金额为整数分）                                  */
/* ------------------------------------------------------------------ */

export interface PromotionRule {
  label: string
  thresholdCents: number
  discountCents: number
}

export const PRICING_RULES = {
  /** 到店自取配送费 */
  pickupShippingFeeCents: 0,
  /** 全国快递模拟运费 */
  expressShippingFeeCents: 1200,
  expressShippingLabel: '全国快递模拟运费',
  /** 西安同城配送：演示片区（名称、范围、地址均为虚构演示信息） */
  localDeliveryRegions: [
    {
      id: 'near',
      name: '演示片区 · 近程',
      shortName: '近程演示片区',
      description: '门店周边虚构范围（演示，非真实配送范围）',
      feeCents: 600,
      capacityReduction: 0,
    },
    {
      id: 'south',
      name: '演示片区 · 城南',
      shortName: '城南演示片区',
      description: '虚构演示片区，仅用于展示不同运费与时段余量',
      feeCents: 1000,
      capacityReduction: 1,
    },
    {
      id: 'north',
      name: '演示片区 · 城北',
      shortName: '城北演示片区',
      description: '虚构演示片区，仅用于展示不同运费与时段余量',
      feeCents: 1500,
      capacityReduction: 2,
    },
  ] as DeliveryRegion[],
  /** 每单满减（按商品小计判断，不含运费；每单最多享受一次） */
  promotions: {
    local: {
      label: '西安鲜作满 ¥268 减 ¥20',
      thresholdCents: 26800,
      discountCents: 2000,
    },
    express: {
      label: '全国寄送满 ¥120 减 ¥10',
      thresholdCents: 12000,
      discountCents: 1000,
    },
  } as Record<Channel, PromotionRule>,
} as const

export const DEFAULT_REGION_ID = 'near'

export function getDeliveryRegion(regionId: string | undefined): DeliveryRegion | undefined {
  return PRICING_RULES.localDeliveryRegions.find((region) => region.id === regionId)
}

/* ------------------------------------------------------------------ */
/* 产能、时段与预订规则                                                */
/* ------------------------------------------------------------------ */

export interface SlotTime {
  start: string
  end: string
}

export const CAPACITY_RULES = {
  /** 未来 N 天（含今天） */
  windowDays: 7,
  slotTimes: {
    pickup: [
      { start: '11:00', end: '12:00' },
      { start: '14:00', end: '15:00' },
      { start: '16:00', end: '17:00' },
      { start: '18:00', end: '19:00' },
    ],
    local_delivery: [
      { start: '10:00', end: '12:00' },
      { start: '14:00', end: '16:00' },
      { start: '16:00', end: '18:00' },
      { start: '18:00', end: '20:00' },
    ],
    express: [{ start: '', end: '' }],
  } as Record<Fulfillment, SlotTime[]>,
  baseCapacity: {
    pickup: 6,
    local_delivery: 4,
    express: 6,
  } as Record<Fulfillment, number>,
  /** 周一店休（0=周日 … 6=周六） */
  storeClosedWeekday: 1,
  /** 周末不发货 */
  expressClosedWeekdays: [0, 6] as number[],
  /** 确定性伪随机：哈希值整除该数时视为已约满，保证可复现 */
  fullEvery: 6,
} as const

/* ------------------------------------------------------------------ */
/* 演示门店与取消规则                                                  */
/* ------------------------------------------------------------------ */

export const DEMO_STORE = {
  name: '素屿·暖焙 西安演示店',
  tag: '演示门店 · 非真实营业信息',
  address: '西安市 · 演示街区 1 号（虚构地址，非真实门店）',
  hours: '10:00–19:00（演示）',
  closedNote: '每周一店休（演示）',
  phone: '029-0000 0000（演示占位）',
} as const

export const CANCEL_POLICY = {
  short: '待支付订单可随时取消，不产生任何扣款；演示支付成功后订单进入备货与制作排期，暂不支持在线取消退款（演示规则）。',
  full: '待支付订单可随时取消，不产生任何扣款；演示支付成功后订单进入备货与制作排期，暂不支持在线取消或退款；如遇问题，请在正式营业场景下联系门店处理。本页面所有支付与退款均为前端模拟，不会真实扣款。',
  refundIllustration: '如需取消已支付订单，正式规则将在接入真实支付后补充（演示）。',
} as const

export const EXPRESS_PROVINCES = [
  '北京市',
  '天津市',
  '河北省',
  '山西省',
  '内蒙古自治区',
  '辽宁省',
  '吉林省',
  '黑龙江省',
  '上海市',
  '江苏省',
  '浙江省',
  '安徽省',
  '福建省',
  '江西省',
  '山东省',
  '河南省',
  '湖北省',
  '湖南省',
  '广东省',
  '广西壮族自治区',
  '海南省',
  '重庆市',
  '四川省',
  '贵州省',
  '云南省',
  '西藏自治区',
  '陕西省',
  '甘肃省',
  '青海省',
  '宁夏回族自治区',
  '新疆维吾尔自治区',
] as const

/* ------------------------------------------------------------------ */
/* 商品分类与合规文案                                                  */
/* ------------------------------------------------------------------ */

export const CATEGORY_OPTIONS: CategoryOption[] = [
  { value: 'all', label: '全部', description: '当前通道的全部上架商品' },
  { value: 'cake', label: '鲜作蛋糕', description: '西安鲜作 · 预约自取或同城配送' },
  { value: 'dessert', label: '轻盈甜点', description: '西安鲜作 · 单人份或分享装' },
  { value: 'bakery', label: '常温烘焙', description: '适合常温寄送的烘焙好物' },
]

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  cake: '鲜作蛋糕',
  dessert: '轻盈甜点',
  bakery: '常温烘焙',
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
