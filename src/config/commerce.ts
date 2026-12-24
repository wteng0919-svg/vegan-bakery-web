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
/* 履约方式（前端展示文案；运费/优惠/资格以后端返回为准）                 */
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
    description: '到素屿·暖焙 西安门店，在预约时段取走新鲜手作。',
    feeNote: '免配送费',
    scheduleTitle: '选择可取日期与时段',
    scheduleHint: '请按预约时段到店，门店周一店休。',
    submitLabel: '提交自取订单',
  },
  local_delivery: {
    id: 'local_delivery',
    channel: 'local',
    label: '西安同城配送',
    shortLabel: '同城配送',
    icon: 'scooter',
    description: '按配送片区预约配送日期与时段，配送费以服务端试算为准。',
    feeNote: '配送费按片区计算',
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
    feeNote: '运费以试算为准',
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
/* 待后端提供 /checkout/options 后移除的本地展示配置                     */
/* ------------------------------------------------------------------ */

/**
 * TODO(backend): 后端暂未提供 GET /api/v1/checkout/options 公共配置接口。
 * 这里保留配送片区（near / south / north ID 与名称说明）和自取门店的展示配置；
 * 价格、优惠、运费、余量和总额全部以 /checkout/quote、/availability/slots、/orders 返回为准。
 * 待后端提供 /checkout/options 后移除本地配置。
 */
export const LOCAL_DELIVERY_REGIONS: DeliveryRegion[] = [
  {
    id: 'near',
    name: '演示片区 · 近程',
    shortName: '近程演示片区',
    description: '门店周边虚构范围（演示，非真实配送范围）',
  },
  {
    id: 'south',
    name: '演示片区 · 城南',
    shortName: '城南演示片区',
    description: '虚构演示片区，配送费与时段余量以服务端返回为准',
  },
  {
    id: 'north',
    name: '演示片区 · 城北',
    shortName: '城北演示片区',
    description: '虚构演示片区，配送费与时段余量以服务端返回为准',
  },
]

export const DEFAULT_REGION_ID = 'near'

export function getDeliveryRegion(regionId: string | undefined): DeliveryRegion | undefined {
  return LOCAL_DELIVERY_REGIONS.find((region) => region.id === regionId)
}

/** 时段查询展示窗口（天）；后端默认未来 7 天，上限由后端校验 */
export const SLOT_QUERY_WINDOW_DAYS = 7

/** 演示门店展示配置；自取订单响应中的门店信息以后端 Order 快照为准 */
export const DEMO_STORE = {
  name: '素屿·暖焙 西安演示店',
  tag: '演示门店 · 非真实营业信息',
  address: '西安市 · 演示街区 1 号（虚构地址，非真实门店）',
  hours: '10:00–19:00（演示）',
  closedNote: '每周一店休（演示）',
  phone: '029-0000 0000（演示占位）',
} as const

/** 取消与预占说明（真实服务端预占与超时释放规则） */
export const CANCEL_POLICY = {
  short:
    '提交订单后会为你预占所选时段与库存，请在预占到期前完成支付；超时未支付将自动取消并释放预占名额与库存。',
  full:
    '提交订单后，服务端会在同一事务内校验并为所选时段、商品库存与产能创建预占，预占有效期默认 15 分钟（具体以订单详情显示的预占到期时间为准）。请在预占到期前完成支付；超时未支付订单将自动取消，并释放预占名额与库存。待支付订单可在订单详情中主动取消，取消后立即释放预占且不产生扣款；已支付订单暂不支持在线取消或退款，如需帮助请联系门店。开发环境可使用模拟支付进行联调，不会产生真实扣款。',
  refundIllustration: '已支付订单如需取消或退款，暂不支持在线办理。',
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
