import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { LIMITS } from '@/config/commerce'
import { buildCartItem } from '@/domain/sku'
import { STORAGE_KEYS, readStorage, writeStorage } from '@/services/storage'
import type {
  CartCollection,
  CartItem,
  Channel,
  CustomizationInput,
  Product,
  ProductSku,
} from '@/types'
import { useChannelStore } from './channel'

export interface AddToCartResult {
  ok: boolean
  added: number
  quantity: number
  message: string
}

function emptyCarts(): CartCollection {
  return { local: [], express: [] }
}

function sanitizeItem(raw: unknown): CartItem | null {
  if (!raw || typeof raw !== 'object') return null
  const item = raw as Partial<CartItem>
  if (
    typeof item.key !== 'string' ||
    typeof item.skuId !== 'string' ||
    typeof item.productSlug !== 'string' ||
    typeof item.productName !== 'string' ||
    typeof item.skuLabel !== 'string' ||
    typeof item.imageKey !== 'string' ||
    typeof item.unitPriceCents !== 'number' ||
    typeof item.basePriceCents !== 'number' ||
    typeof item.maxPerOrder !== 'number' ||
    typeof item.quantity !== 'number'
  ) {
    return null
  }
  const max = Math.max(1, Math.floor(item.maxPerOrder))
  const quantity = Math.min(max, Math.max(1, Math.floor(item.quantity)))
  const customizations =
    item.customizations && typeof item.customizations === 'object' ? item.customizations : {}
  const customSummary = Array.isArray(item.customSummary)
    ? item.customSummary.filter((line): line is string => typeof line === 'string')
    : []
  const imageUrl =
    typeof item.imageUrl === 'string' && item.imageUrl.trim() ? item.imageUrl.trim() : undefined
  const category = typeof item.category === 'string' ? item.category : ''
  return {
    key: item.key,
    productSlug: item.productSlug,
    productName: item.productName,
    category,
    skuId: item.skuId,
    skuLabel: item.skuLabel,
    imageKey: item.imageKey,
    imageUrl,
    basePriceCents: Math.round(item.basePriceCents),
    unitPriceCents: Math.round(item.unitPriceCents),
    maxPerOrder: max,
    quantity,
    customizations: { ...customizations },
    customSummary,
    addedAt: typeof item.addedAt === 'number' ? item.addedAt : Date.now(),
  }
}

function loadCarts(): CartCollection {
  const stored = readStorage<Partial<CartCollection>>(STORAGE_KEYS.cart)
  const carts = emptyCarts()
  if (!stored) return carts
  for (const channel of ['local', 'express'] as Channel[]) {
    const list = Array.isArray(stored[channel]) ? stored[channel] : []
    carts[channel] = list
      .map((item) => sanitizeItem(item))
      .filter((item): item is CartItem => item !== null)
  }
  return carts
}

/**
 * 购物袋：按通道分开保存与计算，切换通道后导航件数、抽屉与结算资格同步切换。
 * 价格快照只用于展示，结算与下单时会由 service 重新计价。
 */
export const useCartStore = defineStore('cart', () => {
  const channelStore = useChannelStore()
  const carts = ref<CartCollection>(loadCarts())

  const items = computed(() => carts.value[channelStore.channel])
  const count = computed(() => items.value.reduce((sum, item) => sum + item.quantity, 0))
  const subtotalCents = computed(() =>
    items.value.reduce((sum, item) => sum + item.unitPriceCents * item.quantity, 0),
  )
  const isEmpty = computed(() => items.value.length === 0)

  function persist(): void {
    writeStorage(STORAGE_KEYS.cart, carts.value)
  }

  function itemsFor(channel: Channel): CartItem[] {
    return carts.value[channel]
  }

  function findItem(key: string): CartItem | undefined {
    return carts.value[channelStore.channel].find((item) => item.key === key)
  }

  function addItem(
    product: Product,
    sku: ProductSku,
    input?: CustomizationInput,
    quantity = 1,
  ): AddToCartResult {
    const channel = channelStore.channel
    if (!product.channels.includes(channel) || !sku.fulfillments.some((f) => (channel === 'express' ? f === 'express' : f !== 'express'))) {
      return { ok: false, added: 0, quantity: 0, message: '这款商品不在当前销售通道中' }
    }

    const desired = Math.max(1, Math.floor(quantity))
    const candidate = buildCartItem(product, sku, input, 1)
    const list = carts.value[channel]
    const existing = list.find((item) => item.key === candidate.key)

    if (existing) {
      const room = candidate.maxPerOrder - existing.quantity
      if (room <= 0) {
        return {
          ok: false,
          added: 0,
          quantity: existing.quantity,
          message: `「${product.name}」每单限购 ${candidate.maxPerOrder} 件，已到达上限`,
        }
      }
      const added = Math.min(room, desired)
      existing.quantity += added
      // 刚加入购物袋时同步当前主图快照（旧条目可能没有 imageUrl）
      existing.imageKey = candidate.imageKey
      existing.imageUrl = candidate.imageUrl
      persist()
      return {
        ok: true,
        added,
        quantity: existing.quantity,
        message:
          added < desired
            ? `已加入 ${added} 件，每单限购 ${candidate.maxPerOrder} 件`
            : `「${product.name}」已加入购物袋`,
      }
    }

    if (list.length >= LIMITS.cartMaxLines) {
      return { ok: false, added: 0, quantity: 0, message: '购物袋里的商品种类已达上限，请先结算或清理' }
    }

    const added = Math.min(desired, candidate.maxPerOrder)
    list.push({
      ...candidate,
      quantity: added,
      addedAt: Date.now(),
    })
    persist()
    return {
      ok: true,
      added,
      quantity: added,
      message:
        added < desired
          ? `已加入 ${added} 件，每单限购 ${candidate.maxPerOrder} 件`
          : `「${product.name}」已加入购物袋`,
    }
  }

  /** 设置数量，返回实际生效的数量（0 表示已移除） */
  function setQuantity(key: string, quantity: number): number {
    const list = carts.value[channelStore.channel]
    const index = list.findIndex((item) => item.key === key)
    if (index < 0) return 0
    const item = list[index]
    if (quantity <= 0) {
      list.splice(index, 1)
      persist()
      return 0
    }
    const next = Math.min(item.maxPerOrder, Math.max(1, Math.floor(quantity)))
    item.quantity = next
    persist()
    return next
  }

  function removeItem(key: string): void {
    const list = carts.value[channelStore.channel]
    const index = list.findIndex((item) => item.key === key)
    if (index >= 0) {
      list.splice(index, 1)
      persist()
    }
  }

  function clearCurrent(): void {
    carts.value[channelStore.channel] = []
    persist()
  }

  function clearAll(): void {
    carts.value = emptyCarts()
    persist()
  }

  function resetAll(): void {
    carts.value = emptyCarts()
    persist()
  }

  return {
    carts,
    items,
    count,
    subtotalCents,
    isEmpty,
    itemsFor,
    findItem,
    addItem,
    setQuantity,
    removeItem,
    clearCurrent,
    clearAll,
    resetAll,
  }
})
