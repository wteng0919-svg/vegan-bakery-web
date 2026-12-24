/* ------------------------------------------------------------------ */
/* 素屿·暖焙 · 顾客端领域类型                                           */
/* 所有金额字段均为「整数分」（cents），展示时统一经 formatMoney 处理。   */
/* ------------------------------------------------------------------ */

export type Channel = 'local' | 'express'
export type Fulfillment = 'pickup' | 'local_delivery' | 'express'
export type ProductCategory = 'cake' | 'dessert' | 'bakery'
export type CategoryFilter = 'all' | ProductCategory
export type ProductImageKey = 'berry' | 'chocolate' | 'lemon' | 'loaf'

/* ----------------------------- 商品 / SKU ----------------------------- */

export type CustomizationOptionType = 'text' | 'choice'
export type CustomizationGroup = 'cake' | 'gift' | 'service' | 'note'

export type CustomizationInput = Record<string, string>

export interface CustomizationChoice {
  value: string
  label: string
  priceDeltaCents: number
  hint?: string
}

export interface CustomizationOption {
  id: string
  type: CustomizationOptionType
  label: string
  group: CustomizationGroup
  helpText?: string
  required?: boolean
  maxLength?: number
  placeholder?: string
  defaultValue: string
  choices?: CustomizationChoice[]
}

export interface ProductSku {
  id: string
  code: string
  specLabel: string
  priceCents: number
  imageKey: ProductImageKey
  /** 该 SKU 支持的全部履约方式（以后端返回为准） */
  fulfillments: Fulfillment[]
  /** 每单限购件数（以后端返回为准） */
  maxPerOrder: number
  customizations: CustomizationOption[]
  isActive?: boolean | null
}

export interface Product {
  id: string
  slug: string
  name: string
  category: ProductCategory
  tagline: string
  description: string
  story: string
  ingredients: string[]
  allergens: string[]
  storage: string
  shelfLife: string
  /** 预订提前量（天），由后端商品数据返回 */
  leadTimeDays: number
  badge?: string
  channels: Channel[]
  imageKey: ProductImageKey
  highlights: string[]
  demoNote?: string
  isActive?: boolean | null
  skus: ProductSku[]
}

export interface CategoryOption {
  value: CategoryFilter
  label: string
  description: string
}

export interface ResolvedCustomizationLine {
  optionId: string
  label: string
  value: string
  displayValue: string
  priceDeltaCents: number
}

export interface CustomizationValidationIssue {
  optionId: string
  message: string
}

/* ------------------------------- 购物袋 ------------------------------- */

export interface CartItem {
  /** skuId + 规范化定制内容签名 */
  key: string
  productSlug: string
  productName: string
  category: ProductCategory
  skuId: string
  skuLabel: string
  imageKey: ProductImageKey
  basePriceCents: number
  unitPriceCents: number
  maxPerOrder: number
  quantity: number
  customizations: CustomizationInput
  customSummary: string[]
  addedAt: number
}

export type CartCollection = Record<Channel, CartItem[]>

/* ----------------------------- 履约与时段 ----------------------------- */

export type SlotStatus = 'open' | 'full' | 'closed' | 'expired'

export interface AvailabilitySlot {
  id: string
  date: string
  start: string
  end: string
  label: string
  capacity: number
  remaining: number
  status: SlotStatus
  reason?: string
}

export interface SlotQuery {
  skuIds: string[]
  fulfillment: Fulfillment
  /** 起始日期 YYYY-MM-DD，默认今天 */
  from?: string
  /** 结束日期 YYYY-MM-DD（含），默认 from + 6 天 */
  to?: string
  regionId?: string
}

/**
 * 本地展示用配送片区配置（仅 id/名称/说明）。
 * 配送费、时段余量、优惠与总额均以 Quote / availability / Order 返回为准。
 */
export interface DeliveryRegion {
  id: string
  name: string
  shortName: string
  description: string
}

/* ----------------------------- 结算与报价 ----------------------------- */

export interface CheckoutItemInput {
  skuId: string
  quantity: number
  customizations: CustomizationInput
}

export interface ContactInput {
  name: string
  phone: string
}

export interface AddressInput {
  /** 西安同城配送：片区 id 保存在 draft.regionId */
  regionId?: string
  province?: string
  city?: string
  district?: string
  detail?: string
}

export interface CheckoutDraft {
  channel: Channel
  fulfillment: Fulfillment
  items: CheckoutItemInput[]
  slotId?: string
  regionId?: string
  contact?: ContactInput
  address?: AddressInput
  agreementAccepted?: boolean
  /** 幂等键：同一提交请求重复到达时不会创建两张订单 */
  clientRequestId?: string
}

export type QuoteIssueCode =
  | 'CART_EMPTY'
  | 'FULFILLMENT_INVALID'
  | 'ITEM_UNAVAILABLE'
  | 'ITEM_CHANNEL_MISMATCH'
  | 'ITEM_FULFILLMENT_MISMATCH'
  | 'QUANTITY_LIMIT'
  | 'CUSTOMIZATION_INVALID'
  | 'REGION_REQUIRED'
  | 'REGION_INVALID'
  | 'SLOT_REQUIRED'
  | 'SLOT_INVALID'
  | 'SLOT_UNAVAILABLE'

export interface QuoteIssue {
  code: QuoteIssueCode
  message: string
  field?: string
  skuId?: string
}

export interface QuoteLine {
  skuId: string
  productSlug: string
  productName: string
  skuLabel: string
  imageKey: ProductImageKey
  quantity: number
  basePriceCents: number
  unitPriceCents: number
  lineTotalCents: number
  customizations: ResolvedCustomizationLine[]
  customSummary: string[]
}

export interface PromotionProgress {
  label: string
  thresholdCents: number
  discountCents: number
  remainingCents: number
  unlocked: boolean
}

export interface Quote {
  channel: Channel
  fulfillment: Fulfillment
  lines: QuoteLine[]
  itemCount: number
  itemsSubtotalCents: number
  customizationTotalCents: number
  shippingFeeCents: number
  shippingLabel: string
  discountCents: number
  discountLabel: string | null
  promotionProgress: PromotionProgress
  totalCents: number
  eligible: boolean
  issues: QuoteIssue[]
  computedAt: string
}

/* ------------------------------- 订单 ------------------------------- */

export type PaymentStatus = 'unpaid' | 'paid' | 'refunding' | 'refunded'
export type ProductionStatus = 'pending' | 'in_progress' | 'ready' | 'cancelled' | 'not_applicable'
export type FulfillmentStatus =
  | 'unfulfilled'
  | 'ready_for_pickup'
  | 'out_for_delivery'
  | 'shipped'
  | 'completed'
  | 'cancelled'

export interface OrderLine {
  skuId: string
  productSlug: string
  productName: string
  skuLabel: string
  imageKey: ProductImageKey
  quantity: number
  basePriceCents: number
  unitPriceCents: number
  lineTotalCents: number
  customizations: ResolvedCustomizationLine[]
  customSummary: string[]
}

export interface OrderAmounts {
  itemsSubtotalCents: number
  customizationTotalCents: number
  shippingFeeCents: number
  shippingLabel: string
  discountCents: number
  discountLabel?: string | null
  totalCents: number
}

export interface FulfillmentInfo {
  channel: Channel
  fulfillment: Fulfillment
  label: string
  slotId?: string
  date?: string
  dateLabel?: string
  timeLabel?: string
  regionId?: string
  regionName?: string
  storeName?: string
  storeAddress?: string
  addressText?: string
  shipNote?: string
}

export interface Order {
  orderNo: string
  channel: Channel
  fulfillment: Fulfillment
  /* 支付、制作、履约分别保存为独立字段，页面只做合成展示 */
  paymentStatus: PaymentStatus
  productionStatus: ProductionStatus
  fulfillmentStatus: FulfillmentStatus
  items: OrderLine[]
  amounts: OrderAmounts
  contact: ContactInput
  fulfillmentInfo: FulfillmentInfo
  cancelPolicy: string
  createdAt: string
  updatedAt: string
  paidAt?: string
  cancelledAt?: string
  clientRequestId?: string
  /** 未支付订单的预占到期时间（UTC ISO） */
  reservationExpiresAt?: string
  /** customer：顾客取消；expired：超时未支付自动取消 */
  cancelReason?: 'customer' | 'expired' | string
  shippedAt?: string
  completedAt?: string
  /** 后台录入的发货物流信息 */
  trackingCompany?: string
  trackingNo?: string
}

export type OrderFilter = 'all' | 'unpaid' | 'active' | 'completed' | 'cancelled'

export interface OrderDisplayStatus {
  code:
    | 'unpaid'
    | 'refunding'
    | 'cancelled'
    | 'completed'
    | 'shipped'
    | 'delivering'
    | 'pickup'
    | 'preparing'
    | 'ready_to_ship'
    | 'paid_pending'
  label: string
  tone: 'warn' | 'info' | 'accent' | 'success' | 'muted'
  description: string
  filterGroup: Exclude<OrderFilter, 'all'>
}

/* --------------------------- 结算表单草稿 --------------------------- */

export interface CheckoutFormDraft {
  fulfillment: Fulfillment | ''
  contactName: string
  contactPhone: string
  /** 西安同城配送：本地展示片区 id（near / south / north） */
  regionId: string
  localDetail: string
  /** 全国寄送地址 */
  province: string
  city: string
  district: string
  expressDetail: string
  slotId: string
  agreementAccepted: boolean
}

export type CheckoutFormDrafts = Record<Channel, CheckoutFormDraft>

export type FieldErrors = Partial<Record<string, string>>

/* ------------------------------- UI ------------------------------- */

export type ToastTone = 'success' | 'info' | 'warn' | 'error'

export interface ToastAction {
  label: string
  run: () => void
}

export interface ToastMessage {
  id: number
  message: string
  tone: ToastTone
  actionLabel?: string
  action?: () => void
}
