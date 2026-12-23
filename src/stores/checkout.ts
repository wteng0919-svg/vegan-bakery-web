import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { DEFAULT_REGION_ID, getDeliveryRegion, isFulfillmentAllowed } from '@/config/commerce'
import { STORAGE_KEYS, readStorage, writeStorage } from '@/services/storage'
import type { Channel, CheckoutFormDraft, CheckoutFormDrafts, Fulfillment } from '@/types'
import { useChannelStore } from './channel'

function defaultFulfillment(channel: Channel): Fulfillment {
  return channel === 'local' ? 'pickup' : 'express'
}

export function createDefaultDraft(channel: Channel): CheckoutFormDraft {
  return {
    fulfillment: defaultFulfillment(channel),
    contactName: '',
    contactPhone: '',
    regionId: DEFAULT_REGION_ID,
    localDetail: '',
    province: '',
    city: '',
    district: '',
    expressDetail: '',
    slotId: '',
    agreementAccepted: false,
  }
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function sanitizeDraft(raw: unknown, channel: Channel): CheckoutFormDraft {
  const base = createDefaultDraft(channel)
  if (!raw || typeof raw !== 'object') return base
  const input = raw as Partial<CheckoutFormDraft>

  const fulfillment: Fulfillment =
    typeof input.fulfillment === 'string' && isFulfillmentAllowed(channel, input.fulfillment as Fulfillment)
      ? (input.fulfillment as Fulfillment)
      : defaultFulfillment(channel)

  const regionId =
    typeof input.regionId === 'string' && getDeliveryRegion(input.regionId)
      ? input.regionId
      : DEFAULT_REGION_ID

  return {
    fulfillment,
    contactName: asString(input.contactName).slice(0, 40),
    contactPhone: asString(input.contactPhone).slice(0, 20),
    regionId,
    localDetail: asString(input.localDetail).slice(0, 200),
    province: asString(input.province),
    city: asString(input.city).slice(0, 40),
    district: asString(input.district).slice(0, 40),
    expressDetail: asString(input.expressDetail).slice(0, 200),
    slotId: asString(input.slotId),
    agreementAccepted: input.agreementAccepted === true,
  }
}

function loadDrafts(): CheckoutFormDrafts {
  const stored = readStorage<Partial<CheckoutFormDrafts>>(STORAGE_KEYS.checkoutDrafts)
  return {
    local: sanitizeDraft(stored?.local, 'local'),
    express: sanitizeDraft(stored?.express, 'express'),
  }
}

/**
 * 结算表单草稿：每个通道独立保存，刷新或返回上一页后仍保留有效内容。
 * 只保存顾客填写的信息，不保存价格或资格结论（这些由 service 重新计算）。
 */
export const useCheckoutStore = defineStore('checkout', () => {
  const channelStore = useChannelStore()
  const drafts = ref<CheckoutFormDrafts>(loadDrafts())

  const currentDraft = computed(() => drafts.value[channelStore.channel])

  function persist(): void {
    writeStorage(STORAGE_KEYS.checkoutDrafts, drafts.value)
  }

  watch(drafts, persist, { deep: true })

  function getDraft(channel: Channel): CheckoutFormDraft {
    return drafts.value[channel]
  }

  function resetDraft(channel: Channel): void {
    drafts.value[channel] = createDefaultDraft(channel)
    persist()
  }

  function resetAll(): void {
    drafts.value = {
      local: createDefaultDraft('local'),
      express: createDefaultDraft('express'),
    }
    persist()
  }

  return { drafts, currentDraft, getDraft, resetDraft, resetAll }
})
