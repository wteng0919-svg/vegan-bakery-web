import { CAPACITY_RULES, PRICING_RULES, getDeliveryRegion, isFulfillmentAllowed } from '@/config/commerce'
import { findSkuByIdInMock } from '@/data/mock/products'
import {
  calculateSelection,
  fulfillmentBelongsToChannel,
  validateCustomizations,
} from '@/domain/sku'
import type { CheckoutDraft, Quote, QuoteIssue, QuoteLine } from '@/types'
import { addDaysKey, todayKey } from '@/utils/date'
import { generateSlotsSync } from './slotsEngine'

/**
 * 模拟后端的报价引擎（纯函数，组件不直接调用）：
 * - 依据 mock 商品配置重新解析 SKU、定制项价差、限购、通道与履约资格
 * - 依据集中配置计算运费、满减、应付总额
 * - 校验所选时段是否仍可预约；所有结果都只是前端模拟，不锁定真实产能
 */
export function buildQuote(draft: CheckoutDraft, now: Date = new Date()): Quote {
  const issues: QuoteIssue[] = []
  const lines: QuoteLine[] = []

  if (!isFulfillmentAllowed(draft.channel, draft.fulfillment)) {
    issues.push({
      code: 'FULFILLMENT_INVALID',
      field: 'fulfillment',
      message: '当前销售通道不支持所选履约方式，请重新选择',
    })
  }

  if (!draft.items || draft.items.length === 0) {
    issues.push({ code: 'CART_EMPTY', field: 'cart', message: '购物袋还是空的，请先挑选喜欢的烘焙' })
  } else {
    for (const item of draft.items) {
      const lookup = findSkuByIdInMock(item.skuId)
      if (!lookup) {
        issues.push({
          code: 'ITEM_UNAVAILABLE',
          field: `item:${item.skuId}`,
          skuId: item.skuId,
          message: '购物袋中有商品已下架，请移除后重试',
        })
        continue
      }

      const { product, sku } = lookup
      const inChannel =
        product.channels.includes(draft.channel) &&
        sku.fulfillments.some((fulfillment) => fulfillmentBelongsToChannel(fulfillment, draft.channel))

      if (!inChannel) {
        issues.push({
          code: 'ITEM_CHANNEL_MISMATCH',
          field: `item:${sku.id}`,
          skuId: sku.id,
          message: `「${product.name}」不在当前销售通道中，请移除后再结算`,
        })
        continue
      }

      if (!sku.fulfillments.includes(draft.fulfillment)) {
        issues.push({
          code: 'ITEM_FULFILLMENT_MISMATCH',
          field: `item:${sku.id}`,
          skuId: sku.id,
          message: `「${product.name}」不支持所选的履约方式，请更换履约方式或移除商品`,
        })
        continue
      }

      const rawQuantity = Number.isFinite(item.quantity) ? Math.floor(item.quantity) : 0
      if (rawQuantity < 1) {
        issues.push({
          code: 'QUANTITY_LIMIT',
          field: `quantity:${sku.id}`,
          skuId: sku.id,
          message: `「${product.name}」数量至少为 1 件`,
        })
        continue
      }

      let quantity = rawQuantity
      if (rawQuantity > sku.maxPerOrder) {
        quantity = sku.maxPerOrder
        issues.push({
          code: 'QUANTITY_LIMIT',
          field: `quantity:${sku.id}`,
          skuId: sku.id,
          message: `「${product.name}」每单限购 ${sku.maxPerOrder} 件，请调整数量`,
        })
      }

      for (const customIssue of validateCustomizations(sku, item.customizations)) {
        issues.push({
          code: 'CUSTOMIZATION_INVALID',
          field: `custom:${sku.id}:${customIssue.optionId}`,
          skuId: sku.id,
          message: `「${product.name}」${customIssue.message}`,
        })
      }

      const selection = calculateSelection(sku, item.customizations)
      lines.push({
        skuId: sku.id,
        productSlug: product.slug,
        productName: product.name,
        skuLabel: sku.specLabel,
        imageKey: sku.imageKey,
        quantity,
        basePriceCents: sku.priceCents,
        unitPriceCents: selection.unitPriceCents,
        lineTotalCents: selection.unitPriceCents * quantity,
        customizations: selection.lines,
        customSummary: selection.customSummary,
      })
    }
  }

  const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0)
  const itemsSubtotalCents = lines.reduce((sum, line) => sum + line.lineTotalCents, 0)
  const customizationTotalCents = lines.reduce(
    (sum, line) => sum + (line.unitPriceCents - line.basePriceCents) * line.quantity,
    0,
  )

  /* ------------------------------ 运费 ------------------------------ */
  let shippingFeeCents = 0
  let shippingLabel = '—'

  if (draft.fulfillment === 'pickup') {
    shippingFeeCents = PRICING_RULES.pickupShippingFeeCents
    shippingLabel = '到店自取 · 免配送费'
  } else if (draft.fulfillment === 'local_delivery') {
    if (!draft.regionId) {
      issues.push({ code: 'REGION_REQUIRED', field: 'regionId', message: '请选择演示配送片区' })
      shippingLabel = '选择演示片区后计算'
    } else {
      const region = getDeliveryRegion(draft.regionId)
      if (!region) {
        issues.push({ code: 'REGION_INVALID', field: 'regionId', message: '所选演示配送片区无效，请重新选择' })
        shippingLabel = '演示片区无效'
      } else {
        shippingFeeCents = region.feeCents
        shippingLabel = `${region.name}配送费`
      }
    }
  } else if (draft.fulfillment === 'express') {
    shippingFeeCents = PRICING_RULES.expressShippingFeeCents
    shippingLabel = PRICING_RULES.expressShippingLabel
  }

  /* ------------------------------ 满减 ------------------------------ */
  const promotion = PRICING_RULES.promotions[draft.channel]
  const discountCents =
    itemsSubtotalCents >= promotion.thresholdCents
      ? Math.min(promotion.discountCents, itemsSubtotalCents)
      : 0
  const promotionProgress = {
    label: promotion.label,
    thresholdCents: promotion.thresholdCents,
    discountCents: promotion.discountCents,
    remainingCents: Math.max(0, promotion.thresholdCents - itemsSubtotalCents),
    unlocked: discountCents > 0,
  }

  /* ------------------------------ 时段 ------------------------------ */
  if (!draft.slotId) {
    issues.push({
      code: 'SLOT_REQUIRED',
      field: 'slot',
      message: draft.fulfillment === 'express' ? '请选择预计发货日期' : '请选择预约日期与时段',
    })
  } else if (isFulfillmentAllowed(draft.channel, draft.fulfillment)) {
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
    const slot = slots.find((item) => item.id === draft.slotId)
    if (!slot) {
      issues.push({
        code: 'SLOT_INVALID',
        field: 'slot',
        message: '所选时段已失效，请重新选择日期与时段',
      })
    } else if (slot.status !== 'open' || slot.remaining < 1) {
      let message = '所选时段已不可预约，请选择其他时段'
      if (slot.status === 'full') message = '所选时段已约满，请选择其他时段'
      else if (slot.status === 'expired') message = '所选时段已过期，请选择其他时段'
      else if (slot.status === 'closed') message = `所选时段不可预约（${slot.reason ?? '未开放'}），请选择其他时段`
      issues.push({ code: 'SLOT_UNAVAILABLE', field: 'slot', message })
    }
  }

  const totalCents = Math.max(0, itemsSubtotalCents - discountCents + shippingFeeCents)

  return {
    channel: draft.channel,
    fulfillment: draft.fulfillment,
    lines,
    itemCount,
    itemsSubtotalCents,
    customizationTotalCents,
    shippingFeeCents,
    shippingLabel,
    discountCents,
    discountLabel: discountCents > 0 ? promotion.label : null,
    promotionProgress,
    totalCents,
    eligible: issues.length === 0 && lines.length > 0,
    issues,
    computedAt: now.toISOString(),
  }
}

/** 选出最需要优先反馈给用户的问题（用于 create 时抛出 ServiceError） */
export function pickPrimaryIssue(issues: QuoteIssue[]): QuoteIssue | undefined {
  const priority: QuoteIssue['code'][] = [
    'CART_EMPTY',
    'ITEM_UNAVAILABLE',
    'ITEM_CHANNEL_MISMATCH',
    'ITEM_FULFILLMENT_MISMATCH',
    'FULFILLMENT_INVALID',
    'QUANTITY_LIMIT',
    'CUSTOMIZATION_INVALID',
    'REGION_REQUIRED',
    'REGION_INVALID',
    'SLOT_REQUIRED',
    'SLOT_INVALID',
    'SLOT_UNAVAILABLE',
  ]
  for (const code of priority) {
    const found = issues.find((issue) => issue.code === code)
    if (found) return found
  }
  return issues[0]
}
