import type {
  CustomizationInput,
  Fulfillment,
  Order,
  OrderAmounts,
  OrderLine,
} from '@/types'
import {
  CANCEL_POLICY,
  CAPACITY_RULES,
  DEMO_STORE,
  FULFILLMENTS,
  PRICING_RULES,
  getDeliveryRegion,
} from '@/config/commerce'
import { calculateSelection } from '@/domain/sku'
import {
  addDaysKey,
  dateWithWeekday,
  todayKey,
  weekdayIndex,
  weekdayLabel,
} from '@/utils/date'
import { findSkuByIdInMock } from './products'

/* ------------------------------------------------------------------ */
/* 首次打开时预置的演示订单：全部带 seed 标记，仅用于查看不同订单状态。     */
/* 日期基于首次打开当天动态生成。                                       */
/* ------------------------------------------------------------------ */

function buildLine(skuId: string, quantity: number, customizations?: CustomizationInput): OrderLine {
  const lookup = findSkuByIdInMock(skuId)
  if (!lookup) throw new Error(`演示订单引用了不存在的 SKU：${skuId}`)
  const selection = calculateSelection(lookup.sku, customizations)
  return {
    skuId,
    productSlug: lookup.product.slug,
    productName: lookup.product.name,
    skuLabel: lookup.sku.specLabel,
    imageKey: lookup.sku.imageKey,
    quantity,
    basePriceCents: lookup.sku.priceCents,
    unitPriceCents: selection.unitPriceCents,
    lineTotalCents: selection.unitPriceCents * quantity,
    customizations: selection.lines,
    customSummary: selection.customSummary,
  }
}

function buildAmounts(
  lines: OrderLine[],
  channel: 'local' | 'express',
  shippingFeeCents: number,
  shippingLabel: string,
): OrderAmounts {
  const itemsSubtotalCents = lines.reduce((sum, line) => sum + line.lineTotalCents, 0)
  const customizationTotalCents = lines.reduce(
    (sum, line) => sum + (line.unitPriceCents - line.basePriceCents) * line.quantity,
    0,
  )
  const promotion = PRICING_RULES.promotions[channel]
  const discountCents = itemsSubtotalCents >= promotion.thresholdCents ? promotion.discountCents : 0
  return {
    itemsSubtotalCents,
    customizationTotalCents,
    shippingFeeCents,
    shippingLabel,
    discountCents,
    discountLabel: discountCents > 0 ? promotion.label : null,
    totalCents: itemsSubtotalCents - discountCents + shippingFeeCents,
  }
}

function isoAt(now: Date, daysOffset: number, hour: number, minute = 0): string {
  const date = new Date(now)
  date.setDate(date.getDate() + daysOffset)
  date.setHours(hour, minute, 0, 0)
  return date.toISOString()
}

/** 往前 / 往后找非周一的西安营业日 */
function nearestLocalOpenDay(startKey: string, step: 1 | -1): string {
  let key = startKey
  let guard = 0
  while (weekdayIndex(key) === CAPACITY_RULES.storeClosedWeekday && guard < 7) {
    key = addDaysKey(key, step)
    guard += 1
  }
  return key
}

function nearestExpressWeekday(startKey: string, step: 1 | -1): string {
  let key = startKey
  let guard = 0
  while (CAPACITY_RULES.expressClosedWeekdays.includes(weekdayIndex(key)) && guard < 7) {
    key = addDaysKey(key, step)
    guard += 1
  }
  return key
}

function localTimeLabel(fulfillment: Fulfillment, index: number): string {
  const slot = CAPACITY_RULES.slotTimes[fulfillment][index]
  return slot ? `${slot.start}–${slot.end}` : '全天'
}

export function createSeedOrders(now: Date = new Date()): Order[] {
  const today = todayKey(now)

  /* 1. 西安自取 · 已支付、制作中 */
  const pickupDate = nearestLocalOpenDay(addDaysKey(today, 3), 1)
  const pickupTime = localTimeLabel('pickup', 2) // 16:00–17:00
  const lines1 = [
    buildLine('berry-6in', 1, {
      plaque: '小满 生日快乐',
      candles: 'star',
      card: '愿你新的一岁，日日有光',
      note: '',
    }),
  ]
  const paid1 = isoAt(now, -1, 15, 10)
  const order1: Order = {
    orderNo: 'XNWB-DEMO-1001',
    channel: 'local',
    fulfillment: 'pickup',
    paymentStatus: 'paid',
    productionStatus: 'in_progress',
    fulfillmentStatus: 'unfulfilled',
    items: lines1,
    amounts: buildAmounts(lines1, 'local', PRICING_RULES.pickupShippingFeeCents, '到店自取 · 免配送费'),
    contact: { name: '林小满', phone: '13800000000' },
    fulfillmentInfo: {
      channel: 'local',
      fulfillment: 'pickup',
      label: FULFILLMENTS.pickup.label,
      slotId: `${pickupDate}_1600`,
      date: pickupDate,
      dateLabel: dateWithWeekday(pickupDate),
      timeLabel: pickupTime,
      storeName: DEMO_STORE.name,
      storeAddress: DEMO_STORE.address,
    },
    cancelPolicy: CANCEL_POLICY.full,
    createdAt: isoAt(now, -1, 15, 10),
    updatedAt: paid1,
    paidAt: paid1,
    seed: true,
  }

  /* 2. 西安同城配送 · 已备好、配送中 */
  const deliveryDate = nearestLocalOpenDay(today, 1)
  const deliveryTime = localTimeLabel('local_delivery', 2) // 16:00–18:00
  const lines2 = [
    buildLine('forest-6in', 1, {
      plaque: '',
      candles: 'classic',
      card: '森林里的可可，给你暖暖的拥抱',
      note: '',
    }),
    buildLine('lemon-cup', 1, {
      packaging: 'gift',
      card: '辛苦了，记得吃甜点',
      note: '',
    }),
  ]
  const southRegion = getDeliveryRegion('south') ?? PRICING_RULES.localDeliveryRegions[1]
  const paid2 = isoAt(now, -2, 11, 20)
  const order2: Order = {
    orderNo: 'XNWB-DEMO-1002',
    channel: 'local',
    fulfillment: 'local_delivery',
    paymentStatus: 'paid',
    productionStatus: 'ready',
    fulfillmentStatus: 'out_for_delivery',
    items: lines2,
    amounts: buildAmounts(lines2, 'local', southRegion.feeCents, `${southRegion.name}配送费`),
    contact: { name: '周禾', phone: '13900000000' },
    fulfillmentInfo: {
      channel: 'local',
      fulfillment: 'local_delivery',
      label: FULFILLMENTS.local_delivery.label,
      slotId: `${deliveryDate}_1600`,
      date: deliveryDate,
      dateLabel: dateWithWeekday(deliveryDate),
      timeLabel: deliveryTime,
      regionId: southRegion.id,
      regionName: southRegion.name,
      addressText: `演示市 · ${southRegion.name} · 演示路 18 号 2 单元 302 室（虚构地址）`,
    },
    cancelPolicy: CANCEL_POLICY.full,
    createdAt: isoAt(now, -2, 11, 5),
    updatedAt: isoAt(now, -1, 17, 30),
    paidAt: paid2,
    seed: true,
  }

  /* 3. 西安自取 · 已完成 */
  const pastPickupDate = nearestLocalOpenDay(addDaysKey(today, -8), -1)
  const pastPickupTime = localTimeLabel('pickup', 1) // 14:00–15:00
  const lines3 = [
    buildLine('lemon-cup', 2, { packaging: 'simple', card: '', note: '' }),
  ]
  const paid3 = isoAt(now, -10, 10, 15)
  const order3: Order = {
    orderNo: 'XNWB-DEMO-1003',
    channel: 'local',
    fulfillment: 'pickup',
    paymentStatus: 'paid',
    productionStatus: 'ready',
    fulfillmentStatus: 'completed',
    items: lines3,
    amounts: buildAmounts(lines3, 'local', PRICING_RULES.pickupShippingFeeCents, '到店自取 · 免配送费'),
    contact: { name: '陈屿', phone: '13700000000' },
    fulfillmentInfo: {
      channel: 'local',
      fulfillment: 'pickup',
      label: FULFILLMENTS.pickup.label,
      slotId: `${pastPickupDate}_1400`,
      date: pastPickupDate,
      dateLabel: dateWithWeekday(pastPickupDate),
      timeLabel: pastPickupTime,
      storeName: DEMO_STORE.name,
      storeAddress: DEMO_STORE.address,
    },
    cancelPolicy: CANCEL_POLICY.full,
    createdAt: isoAt(now, -10, 10, 0),
    updatedAt: isoAt(now, -8, 15, 5),
    paidAt: paid3,
    seed: true,
  }

  /* 4. 全国寄送 · 已取消并完成演示退款 */
  const pastShipDate = nearestExpressWeekday(addDaysKey(today, -11), -1)
  const lines4 = [
    buildLine('loaf-whole', 1, { slices: 'whole', packaging: 'standard', card: '', note: '' }),
  ]
  const paid4 = isoAt(now, -13, 9, 40)
  const order4: Order = {
    orderNo: 'XNWB-DEMO-1004',
    channel: 'express',
    fulfillment: 'express',
    paymentStatus: 'refunded',
    productionStatus: 'cancelled',
    fulfillmentStatus: 'cancelled',
    items: lines4,
    amounts: buildAmounts(
      lines4,
      'express',
      PRICING_RULES.expressShippingFeeCents,
      PRICING_RULES.expressShippingLabel,
    ),
    contact: { name: '苏禾', phone: '13600000000' },
    fulfillmentInfo: {
      channel: 'express',
      fulfillment: 'express',
      label: FULFILLMENTS.express.label,
      slotId: `${pastShipDate}_ship`,
      date: pastShipDate,
      dateLabel: dateWithWeekday(pastShipDate),
      timeLabel: `预计发货日 · ${weekdayLabel(pastShipDate)}（演示）`,
      addressText: '演示省 · 演示市 · 演示区 · 演示路 1 号（虚构地址）',
      shipNote: '已取消 · 演示退款已完成，未产生真实扣款',
    },
    cancelPolicy: CANCEL_POLICY.full,
    createdAt: isoAt(now, -13, 9, 30),
    updatedAt: isoAt(now, -12, 10, 0),
    paidAt: paid4,
    cancelledAt: isoAt(now, -12, 10, 0),
    seed: true,
  }

  return [order1, order2, order3, order4]
}
