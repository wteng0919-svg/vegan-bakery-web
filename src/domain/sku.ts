import type {
  CartItem,
  Channel,
  CustomizationChoice,
  CustomizationInput,
  CustomizationOption,
  CustomizationValidationIssue,
  Product,
  ProductSku,
  ResolvedCustomizationLine,
} from '@/types'
import { pickCartImageUrl } from '@/utils/assets'
import { formatPriceDelta } from '@/utils/money'

/** 通道与履约方式的对应关系：全国寄送只看 express，西安鲜作看自取 / 同城配送 */
export function fulfillmentBelongsToChannel(fulfillment: string, channel: Channel): boolean {
  return channel === 'express' ? fulfillment === 'express' : fulfillment === 'pickup' || fulfillment === 'local_delivery'
}

/** 某商品在当前通道下可售的 SKU 列表（配置来自 service 返回的数据，不直接读 mock 文件） */
export function getSkusForChannel(product: Product, channel: Channel): ProductSku[] {
  return product.skus.filter((sku) => sku.fulfillments.some((fulfillment) => fulfillmentBelongsToChannel(fulfillment, channel)))
}

export function getDefaultSkuForChannel(product: Product, channel: Channel): ProductSku | undefined {
  return getSkusForChannel(product, channel)[0]
}

/** SKU 的默认定制项（用于快速加购与表单初始化） */
export function getDefaultCustomizations(sku: ProductSku): CustomizationInput {
  const result: CustomizationInput = {}
  for (const option of sku.customizations) {
    if (option.type === 'choice') {
      const hasDefault = option.choices?.some((choice) => choice.value === option.defaultValue)
      result[option.id] = hasDefault ? option.defaultValue : (option.choices?.[0]?.value ?? '')
    } else {
      result[option.id] = option.defaultValue ?? ''
    }
  }
  return result
}

function findChoice(option: CustomizationOption, value: string): CustomizationChoice | undefined {
  return option.choices?.find((choice) => choice.value === value)
}

/** 把任意输入规范为合法结构：无效选项回退默认值、文字去除首尾空白 */
export function normalizeCustomizations(sku: ProductSku, input?: CustomizationInput): CustomizationInput {
  const source = input ?? {}
  const result: CustomizationInput = {}
  for (const option of sku.customizations) {
    const raw = source[option.id]
    if (option.type === 'choice') {
      const value = typeof raw === 'string' ? raw : ''
      result[option.id] = findChoice(option, value) ? value : option.defaultValue
    } else {
      result[option.id] = typeof raw === 'string' ? raw.trim() : (option.defaultValue ?? '')
    }
  }
  return result
}

/** 提交前 / 报价前校验定制项（字数与选项合法性） */
export function validateCustomizations(
  sku: ProductSku,
  input?: CustomizationInput,
): CustomizationValidationIssue[] {
  const issues: CustomizationValidationIssue[] = []
  const source = input ?? {}
  for (const option of sku.customizations) {
    const raw = source[option.id]
    if (option.type === 'choice') {
      const value = typeof raw === 'string' ? raw : ''
      if (!value) {
        if (option.required) issues.push({ optionId: option.id, message: `请选择${option.label}` })
        continue
      }
      if (!findChoice(option, value)) {
        issues.push({ optionId: option.id, message: `${option.label}的选项无效，请重新选择` })
      }
    } else {
      const value = typeof raw === 'string' ? raw.trim() : ''
      if (option.required && !value) {
        issues.push({ optionId: option.id, message: `请填写${option.label}` })
        continue
      }
      if (option.maxLength && value.length > option.maxLength) {
        issues.push({ optionId: option.id, message: `${option.label}最多 ${option.maxLength} 个字` })
      }
    }
  }
  return issues
}

export interface SelectionResult {
  customizations: CustomizationInput
  lines: ResolvedCustomizationLine[]
  customSummary: string[]
  deltaCents: number
  unitPriceCents: number
}

/** 解析已选定制项、价差、小计单价与摘要 */
export function calculateSelection(sku: ProductSku, input?: CustomizationInput): SelectionResult {
  const normalized = normalizeCustomizations(sku, input)
  const lines: ResolvedCustomizationLine[] = []
  let deltaCents = 0

  for (const option of sku.customizations) {
    const value = normalized[option.id] ?? ''
    if (option.type === 'choice') {
      const choice = findChoice(option, value)
      if (!choice) continue
      deltaCents += choice.priceDeltaCents
      lines.push({
        optionId: option.id,
        label: option.label,
        value: choice.value,
        displayValue: choice.label,
        priceDeltaCents: choice.priceDeltaCents,
      })
    } else if (value) {
      lines.push({
        optionId: option.id,
        label: option.label,
        value,
        displayValue: value,
        priceDeltaCents: 0,
      })
    }
  }

  const customSummary = lines.map((line) => {
    const delta = line.priceDeltaCents ? `（${formatPriceDelta(line.priceDeltaCents)}）` : ''
    return `${line.label}：${line.displayValue}${delta}`
  })

  return {
    customizations: normalized,
    lines,
    customSummary,
    deltaCents,
    unitPriceCents: sku.priceCents + deltaCents,
  }
}

export function customizationSignature(skuId: string, normalized: CustomizationInput): string {
  const pairs = Object.keys(normalized)
    .sort()
    .map((key) => [key, normalized[key]])
  return `${skuId}::${JSON.stringify(pairs)}`
}

export function buildCartItem(
  product: Product,
  sku: ProductSku,
  input: CustomizationInput | undefined,
  quantity: number,
): CartItem {
  const selection = calculateSelection(sku, input)
  return {
    key: customizationSignature(sku.id, selection.customizations),
    productSlug: product.slug,
    productName: product.name,
    category: product.category,
    skuId: sku.id,
    skuLabel: sku.specLabel,
    imageKey: sku.imageKey,
    imageUrl: pickCartImageUrl(product, sku),
    basePriceCents: sku.priceCents,
    unitPriceCents: selection.unitPriceCents,
    maxPerOrder: sku.maxPerOrder,
    quantity,
    customizations: selection.customizations,
    customSummary: selection.customSummary,
    addedAt: Date.now(),
  }
}
