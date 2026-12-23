import {
  CANCEL_POLICY,
  CAPACITY_RULES,
  CHANNELS,
  DEMO_STORE,
  FULFILLMENTS,
  getDeliveryRegion,
  isFulfillmentAllowed,
} from '@/config/commerce'
import { createSeedOrders } from '@/data/mock/seedOrders'
import type {
  AddressInput,
  Channel,
  CheckoutDraft,
  FulfillmentInfo,
  Order,
  OrderLine,
} from '@/types'
import {
  normalizeAddress,
  normalizeContact,
  validateContactName,
  validateExpressAddress,
  validateLocalDetail,
  validatePhone,
  validateRegion,
} from '@/domain/validation'
import { addDaysKey, dateWithWeekday, todayKey } from '@/utils/date'
import { randomOrderSuffix } from '@/utils/id'
import { ServiceError } from './errors'
import { buildQuote, pickPrimaryIssue } from './quoteEngine'
import { DELAYS, wait } from './simulate'
import { generateSlotsSync } from './slotsEngine'
import { STORAGE_KEYS, hasStorageKey, readStorage, removeStorage, writeStorage } from './storage'

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

/** 读取订单；首次访问（或存储损坏）时写入预置的演示订单 */
function loadOrders(): Order[] {
  if (!hasStorageKey(STORAGE_KEYS.orders)) {
    const seeds = createSeedOrders(new Date())
    writeStorage(STORAGE_KEYS.orders, seeds)
    return seeds
  }
  const stored = readStorage<Order[]>(STORAGE_KEYS.orders)
  if (!Array.isArray(stored)) {
    const seeds = createSeedOrders(new Date())
    writeStorage(STORAGE_KEYS.orders, seeds)
    return seeds
  }
  return stored
}

function saveOrders(orders: Order[]): void {
  writeStorage(STORAGE_KEYS.orders, orders)
}

function sortOrders(orders: Order[]): Order[] {
  return [...orders].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
}

function generateOrderNo(orders: Order[], now: Date): string {
  const datePart = `${String(now.getFullYear()).slice(-2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`
  const existing = new Set(orders.map((order) => order.orderNo))
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const orderNo = `XNWB-${datePart}-${randomOrderSuffix(4)}`
    if (!existing.has(orderNo)) return orderNo
  }
  return `XNWB-${datePart}-${Date.now().toString(36).toUpperCase().slice(-6)}`
}

function findOrderOrThrow(orders: Order[], orderNo: string): Order {
  const order = orders.find((item) => item.orderNo === orderNo)
  if (!order) {
    throw new ServiceError('NOT_FOUND', '没有找到这笔订单，它可能不存在或已被演示数据重置', {
      field: 'orderNo',
    })
  }
  return order
}

interface BuiltFulfillmentInfo {
  info: FulfillmentInfo
  address: AddressInput
}

/** 校验联系人与履约地址，并生成订单中的履约快照 */
function validateAndBuildFulfillment(
  draft: CheckoutDraft,
  channel: Channel,
  now: Date,
): BuiltFulfillmentInfo {
  const contact = normalizeContact(draft.contact)
  const nameError = validateContactName(contact.name)
  if (nameError) throw new ServiceError('VALIDATION_ERROR', nameError, { field: 'contactName' })
  const phoneError = validatePhone(contact.phone)
  if (phoneError) throw new ServiceError('VALIDATION_ERROR', phoneError, { field: 'contactPhone' })

  if (!isFulfillmentAllowed(channel, draft.fulfillment)) {
    throw new ServiceError('FULFILLMENT_INVALID', '当前销售通道不支持所选履约方式，请重新选择', {
      field: 'fulfillment',
    })
  }

  const address = normalizeAddress(draft.address)
  const today = todayKey(now)
  const slots = generateSlotsSync(
    {
      skuIds: (draft.items ?? []).map((item) => item.skuId),
      fulfillment: draft.fulfillment,
      from: today,
      to: addDaysKey(today, CAPACITY_RULES.windowDays - 1),
      regionId: draft.regionId,
    },
    now,
  )
  const slot = draft.slotId ? slots.find((item) => item.id === draft.slotId) : undefined
  if (!slot) {
    throw new ServiceError('SLOT_INVALID', '所选时段已失效，请重新选择日期与时段', { field: 'slot' })
  }
  if (slot.status !== 'open' || slot.remaining < 1) {
    const message =
      slot.status === 'full'
        ? '所选时段已约满，请选择其他时段'
        : slot.status === 'expired'
          ? '所选时段已过期，请选择其他时段'
          : `所选时段不可预约（${slot.reason ?? '未开放'}），请选择其他时段`
    throw new ServiceError('SLOT_UNAVAILABLE', message, { field: 'slot' })
  }

  const base = FULFILLMENTS[draft.fulfillment]
  const dateLabel = dateWithWeekday(slot.date)

  if (draft.fulfillment === 'pickup') {
    return {
      address,
      info: {
        channel,
        fulfillment: 'pickup',
        label: base.label,
        slotId: slot.id,
        date: slot.date,
        dateLabel,
        timeLabel: `${slot.start}–${slot.end}`,
        storeName: DEMO_STORE.name,
        storeAddress: DEMO_STORE.address,
      },
    }
  }

  if (draft.fulfillment === 'local_delivery') {
    const regionCheck = validateRegion(draft.regionId)
    if (regionCheck) {
      throw new ServiceError('REGION_REQUIRED', regionCheck, { field: 'regionId' })
    }
    const region = getDeliveryRegion(draft.regionId)
    if (!region) throw new ServiceError('REGION_INVALID', '所选演示配送片区无效', { field: 'regionId' })
    const detailError = validateLocalDetail(address.detail)
    if (detailError) throw new ServiceError('VALIDATION_ERROR', detailError, { field: 'localDetail' })
    return {
      address: { ...address, regionId: region.id },
      info: {
        channel,
        fulfillment: 'local_delivery',
        label: base.label,
        slotId: slot.id,
        date: slot.date,
        dateLabel,
        timeLabel: `${slot.start}–${slot.end}`,
        regionId: region.id,
        regionName: region.name,
        addressText: `演示市 · ${region.name} · ${address.detail}`,
      },
    }
  }

  // 全国寄送
  const expressErrors = validateExpressAddress({
    province: address.province,
    city: address.city,
    district: address.district,
    expressDetail: address.detail,
  })
  const firstExpressError = Object.entries(expressErrors)[0]
  if (firstExpressError) {
    const [field, message] = firstExpressError
    throw new ServiceError('VALIDATION_ERROR', message ?? '请完整填写收件地址', { field })
  }
  return {
    address,
    info: {
      channel,
      fulfillment: 'express',
      label: base.label,
      slotId: slot.id,
      date: slot.date,
      dateLabel,
      timeLabel: '预计发货日（非到达日）',
      addressText: `${address.province} ${address.city} ${address.district} ${address.detail}`,
      shipNote: '所选日期为预计发货日，不是到达日期；不承诺固定到达时间（演示）。',
    },
  }
}

/**
 * 订单服务：模拟后端的订单创建、查询、演示支付与取消。
 * 所有订单持久化在 localStorage（键名带 demo 命名空间）。
 */
export const orderService = {
  /** 创建订单：重新校验资格与表单、再次调用报价引擎，并使用 clientRequestId 防止重复下单 */
  async create(draft: CheckoutDraft): Promise<Order> {
    await wait(DELAYS.create)
    if (!draft || !CHANNELS[draft.channel]) {
      throw new ServiceError('VALIDATION_ERROR', '订单信息不完整，请刷新后重试')
    }
    const orders = loadOrders()

    // 幂等：同一提交请求重复到达时直接返回已创建订单
    if (draft.clientRequestId) {
      const existing = orders.find((order) => order.clientRequestId === draft.clientRequestId)
      if (existing) return clone(existing)
    }

    if (draft.agreementAccepted !== true) {
      throw new ServiceError('VALIDATION_ERROR', '请先阅读并勾选同意演示下单说明', {
        field: 'agreement',
      })
    }

    const now = new Date()
    const { info, address } = validateAndBuildFulfillment(draft, draft.channel, now)

    // 提交时再次校验商品资格、时段与金额
    const normalizedDraft: CheckoutDraft = {
      ...draft,
      slotId: info.slotId,
      regionId: info.regionId,
      contact: normalizeContact(draft.contact),
      address,
    }
    const quote = buildQuote(normalizedDraft, now)
    if (quote.issues.length > 0 || !quote.eligible) {
      const primary = pickPrimaryIssue(quote.issues)
      if (primary) {
        throw new ServiceError(primary.code, primary.message, {
          field: primary.field,
          details: { skuId: primary.skuId },
        })
      }
      throw new ServiceError('VALIDATION_ERROR', '订单校验未通过，请检查后重试')
    }

    const items: OrderLine[] = quote.lines.map((line) => ({ ...line }))
    const timestamp = now.toISOString()
    const order: Order = {
      orderNo: generateOrderNo(orders, now),
      channel: draft.channel,
      fulfillment: draft.fulfillment,
      paymentStatus: 'unpaid',
      productionStatus: 'pending',
      fulfillmentStatus: 'unfulfilled',
      items,
      amounts: {
        itemsSubtotalCents: quote.itemsSubtotalCents,
        customizationTotalCents: quote.customizationTotalCents,
        shippingFeeCents: quote.shippingFeeCents,
        shippingLabel: quote.shippingLabel,
        discountCents: quote.discountCents,
        discountLabel: quote.discountLabel,
        totalCents: quote.totalCents,
      },
      contact: normalizeContact(draft.contact),
      fulfillmentInfo: info,
      cancelPolicy: CANCEL_POLICY.full,
      createdAt: timestamp,
      updatedAt: timestamp,
      seed: false,
      clientRequestId: draft.clientRequestId,
    }

    saveOrders([order, ...orders])
    return clone(order)
  },

  /** 读取全部订单（按创建时间倒序） */
  async list(): Promise<Order[]> {
    await wait(DELAYS.orders)
    return clone(sortOrders(loadOrders()))
  },

  /** 按订单号读取单个订单 */
  async get(orderNo: string): Promise<Order> {
    await wait(DELAYS.orderDetail)
    const orders = loadOrders()
    return clone(findOrderOrThrow(orders, orderNo))
  },

  /** 取消订单：仅待支付且未取消的订单可取消；不会产生真实扣款 */
  async cancel(orderNo: string): Promise<Order> {
    await wait(DELAYS.cancel)
    const orders = loadOrders()
    const order = findOrderOrThrow(orders, orderNo)

    if (order.fulfillmentStatus === 'cancelled' || order.paymentStatus === 'refunded') {
      throw new ServiceError('ORDER_CANCELLED', '订单已经取消，无需重复操作')
    }
    if (order.paymentStatus !== 'unpaid') {
      throw new ServiceError('CANNOT_CANCEL', '已支付订单暂不支持在线取消或退款（演示规则）', {
        field: 'order',
      })
    }

    const nowIso = new Date().toISOString()
    order.fulfillmentStatus = 'cancelled'
    order.productionStatus = 'cancelled'
    order.cancelledAt = nowIso
    order.updatedAt = nowIso
    saveOrders(orders)
    return clone(order)
  },

  /** 演示支付：只对待支付订单生效，重复调用保持幂等，不会真实扣款 */
  async demoPay(orderNo: string): Promise<Order> {
    await wait(DELAYS.pay)
    const orders = loadOrders()
    const order = findOrderOrThrow(orders, orderNo)

    if (order.fulfillmentStatus === 'cancelled' || order.paymentStatus === 'refunded') {
      throw new ServiceError('ORDER_CANCELLED', '订单已取消，无法进行演示支付')
    }
    if (order.paymentStatus === 'paid') {
      return clone(order)
    }
    if (order.paymentStatus !== 'unpaid') {
      throw new ServiceError('ALREADY_PAID', '当前订单状态不支持演示支付')
    }

    const nowIso = new Date().toISOString()
    order.paymentStatus = 'paid'
    order.paidAt = nowIso
    order.updatedAt = nowIso
    // 支付与制作是两个独立字段：支付成功后制作状态仍为 pending，等待排期
    saveOrders(orders)
    return clone(order)
  },

  /** 重置演示订单：恢复为本次首次打开时生成的预置演示订单 */
  async resetDemoData(): Promise<void> {
    await wait(160)
    removeStorage(STORAGE_KEYS.orders)
    const seeds = createSeedOrders(new Date())
    writeStorage(STORAGE_KEYS.orders, seeds)
  },
}
