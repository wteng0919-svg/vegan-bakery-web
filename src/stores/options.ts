import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { getErrorMessage, optionsService } from '@/services'
import type {
  BookingOptions,
  CancellationOptions,
  Channel,
  CheckoutOptions,
  CheckoutStoreInfo,
  DeliveryRegion,
  ExpressOptions,
  PromotionOption,
} from '@/types'

/**
 * 公共结算配置（GET /api/v1/checkout/options）集中状态。
 * - 不写入 localStorage，避免管理员修改后继续使用浏览器旧值
 * - 合并并发加载；支持 force 刷新与失败重试
 * - 失败时清空内存配置并暴露真实错误，不回退任何旧静态配置
 */
export const useOptionsStore = defineStore('options', () => {
  const options = ref<CheckoutOptions | null>(null)
  const loading = ref(false)
  const loaded = ref(false)
  const error = ref('')
  /** 每次成功加载递增，供结算页在配置刷新后重新试算 Quote */
  const revision = ref(0)

  let inflight: Promise<CheckoutOptions | null> | null = null
  let requestSeq = 0

  async function load(force = false): Promise<CheckoutOptions | null> {
    if (inflight) return inflight
    if (!force && loaded.value && options.value) return options.value

    const seq = (requestSeq += 1)
    loading.value = true
    error.value = ''

    const request = (async (): Promise<CheckoutOptions | null> => {
      try {
        const result = await optionsService.getCheckoutOptions()
        if (seq !== requestSeq) return options.value
        options.value = result
        loaded.value = true
        error.value = ''
        revision.value += 1
        return result
      } catch (err) {
        if (seq !== requestSeq) return null
        options.value = null
        loaded.value = false
        error.value = getErrorMessage(err, '结算配置加载失败，请稍后再试')
        return null
      } finally {
        if (seq === requestSeq) {
          loading.value = false
          inflight = null
        }
      }
    })()

    inflight = request
    return request
  }

  function refresh(): Promise<CheckoutOptions | null> {
    return load(true)
  }

  const store = computed<CheckoutStoreInfo | null>(() => options.value?.store ?? null)
  const deliveryRegions = computed<DeliveryRegion[]>(() => {
    const list = options.value?.deliveryRegions ?? []
    return [...list].sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id))
  })
  const express = computed<ExpressOptions | null>(() => options.value?.express ?? null)
  const promotions = computed<PromotionOption[]>(() => options.value?.promotions ?? [])
  const booking = computed<BookingOptions | null>(() => options.value?.booking ?? null)
  const cancellation = computed<CancellationOptions | null>(() => options.value?.cancellation ?? null)

  function promotionFor(channel: Channel): PromotionOption | null {
    return promotions.value.find((item) => item.channel === channel) ?? null
  }

  return {
    options,
    loading,
    loaded,
    error,
    revision,
    store,
    deliveryRegions,
    express,
    promotions,
    booking,
    cancellation,
    promotionFor,
    load,
    refresh,
  }
})
