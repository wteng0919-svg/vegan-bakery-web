<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { BRAND } from '@/config/brand'
import {
  CHANNELS,
  EXPRESS_SCOPE_TEXT,
  FULFILLMENTS,
  LIMITS,
  isFulfillmentAllowed,
} from '@/config/commerce'
import {
  validateContactFields,
  validateExpressAddress,
  validateLocalDetail,
  validateProvince,
  validateRegion,
} from '@/domain/validation'
import {
  availabilityService,
  checkoutService,
  getErrorMessage,
  isServiceError,
  orderService,
} from '@/services'
import { useCartStore } from '@/stores/cart'
import { useChannelStore } from '@/stores/channel'
import { useCheckoutStore } from '@/stores/checkout'
import { useOptionsStore } from '@/stores/options'
import { useUiStore } from '@/stores/ui'
import type {
  AvailabilitySlot,
  CheckoutDraft,
  Fulfillment,
  FieldErrors,
  Quote,
} from '@/types'
import { addDaysKey, todayKey } from '@/utils/date'
import { createRequestId } from '@/utils/id'
import { formatMoney } from '@/utils/money'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppSpinner from '@/components/ui/AppSpinner.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import SlotPicker from '@/components/checkout/SlotPicker.vue'
import CheckoutSummary from '@/components/checkout/CheckoutSummary.vue'

const router = useRouter()
const channelStore = useChannelStore()
const cartStore = useCartStore()
const checkoutStore = useCheckoutStore()
const optionsStore = useOptionsStore()
const ui = useUiStore()

const draft = computed(() => checkoutStore.currentDraft)
const channel = computed(() => channelStore.channel)
const channelConfig = computed(() => CHANNELS[channel.value])
const cartItems = computed(() => cartStore.items)
const skuIds = computed(() => Array.from(new Set(cartItems.value.map((item) => item.skuId))))
const skuSignature = computed(() => [...skuIds.value].sort().join(','))
const cartQtySignature = computed(() =>
  cartItems.value
    .map((item) => `${item.skuId}:${item.quantity}:${JSON.stringify(item.customizations)}`)
    .sort()
    .join('|'),
)

/* ------------------------ 公共结算配置（/checkout/options） ------------------------ */
const options = computed(() => optionsStore.options)
const regions = computed(() => optionsStore.deliveryRegions)
const expressOptions = computed(() => optionsStore.express)
const expressProvinces = computed(() => expressOptions.value?.provinces ?? [])
const booking = computed(() => optionsStore.booking)
const windowDays = computed(() => booking.value?.windowDays ?? 0)
const reservationMinutes = computed(() => booking.value?.reservationMinutes ?? 0)
const currentPromotion = computed(() => optionsStore.promotionFor(channel.value))

function defaultFulfillment(channelValue: typeof channel.value): Fulfillment {
  return channelValue === 'local' ? 'pickup' : 'express'
}

const channelFulfillments = computed<Fulfillment[]>(() =>
  channelConfig.value.fulfillments.filter(
    (id): id is Fulfillment => !!FULFILLMENTS[id] && isFulfillmentAllowed(channel.value, id),
  ),
)

function isFulfillmentEnabled(id: Fulfillment): boolean {
  const opts = options.value
  if (!opts) return false
  if (!isFulfillmentAllowed(channel.value, id)) return false
  if (id === 'pickup') return !!opts.store
  if (id === 'local_delivery') return opts.deliveryRegions.length > 0
  if (id === 'express') return opts.express.provinces.length > 0
  return false
}

function fulfillmentDisabledReason(id: Fulfillment): string {
  const opts = options.value
  if (!opts) return '结算配置加载中，暂不可选择。'
  if (id === 'pickup') return !opts.store ? '门店信息暂未配置，到店自取暂不可用。' : ''
  if (id === 'local_delivery') {
    return opts.deliveryRegions.length === 0 ? '当前暂无可配送片区，同城配送暂不可用。' : ''
  }
  if (id === 'express') {
    return opts.express.provinces.length === 0 ? '当前暂无可寄送省份，全国寄送暂不可用。' : ''
  }
  return ''
}

const availableFulfillmentIds = computed<Fulfillment[]>(() =>
  channelFulfillments.value.filter((id) => isFulfillmentEnabled(id)),
)

const noAvailableFulfillmentReason = computed(() => {
  const opts = options.value
  if (!opts) return ''
  if (availableFulfillmentIds.value.length > 0) return ''
  if (channel.value === 'express') return '当前暂无可寄送省份，全国寄送暂不可用。'
  const parts: string[] = []
  if (!opts.store) parts.push('门店信息暂未配置，到店自取暂不可用')
  if (opts.deliveryRegions.length === 0) parts.push('当前暂无可配送片区，同城配送暂不可用')
  return `${parts.join('；')}。暂时无法下单，请稍后重试或切换通道。`
})

const fulfillment = computed<Fulfillment>(() => {
  const current = draft.value.fulfillment
  if (options.value) {
    if (current && availableFulfillmentIds.value.includes(current)) return current
    if (availableFulfillmentIds.value.length > 0) return availableFulfillmentIds.value[0]
  }
  if (current && channelFulfillments.value.includes(current)) return current
  return defaultFulfillment(channel.value)
})
const activeFulfillmentEnabled = computed(() => isFulfillmentEnabled(fulfillment.value))
const fulfillmentConfig = computed(() => FULFILLMENTS[fulfillment.value])
const fulfillmentOptions = computed(() => channelFulfillments.value.map((id) => FULFILLMENTS[id]))
const region = computed(() =>
  fulfillment.value === 'local_delivery'
    ? regions.value.find((item) => item.id === draft.value.regionId)
    : undefined,
)
const contactLabel = computed(() => {
  if (fulfillment.value === 'express') return '收件人'
  if (fulfillment.value === 'local_delivery') return '收货人'
  return '联系人'
})

/** 履约方式卡片上的中性标签：不写死具体运费/满减金额，费用细节由 options/Quote 提供 */
const fulfillmentBadge = computed<Record<Fulfillment, string>>(() => {
  const opts = options.value
  const localFee = opts?.deliveryRegions.length
    ? Math.min(...opts.deliveryRegions.map((item) => item.feeCents))
    : null
  return {
    pickup: opts?.store ? '门店自取' : '暂不可用',
    local_delivery: localFee !== null ? `配送费 ${formatMoney(localFee)} 起` : '暂不可用',
    express: opts?.express ? `${opts.express.shippingLabel} ${formatMoney(opts.express.shippingFeeCents)}` : '暂不可用',
  }
})

const fulfillmentNotice = ref('')
const regionNotice = ref('')
const provinceNotice = ref('')
const slotNotice = ref('')
const provinceSelectValue = computed(() =>
  expressProvinces.value.includes(draft.value.province) ? draft.value.province : '',
)

/* ------------------------------ 时段 ------------------------------ */
const slots = ref<AvailabilitySlot[]>([])
const slotsLoading = ref(false)
const slotsError = ref<string | null>(null)
let slotsSeq = 0

const scheduleReady = computed(() => {
  if (!options.value) return false
  if (!activeFulfillmentEnabled.value) return false
  if (windowDays.value <= 0) return false
  if (fulfillment.value === 'local_delivery' && !region.value) return false
  return true
})

async function loadSlots(): Promise<void> {
  const seq = (slotsSeq += 1)
  if (cartStore.isEmpty || !scheduleReady.value) {
    slots.value = []
    slotsLoading.value = false
    slotsError.value = null
    return
  }
  slotsLoading.value = true
  slotsError.value = null
  const requestFulfillment = fulfillment.value
  const requestRegionId =
    requestFulfillment === 'local_delivery' ? draft.value.regionId : undefined
  const requestWindowDays = windowDays.value
  try {
    const today = todayKey()
    const result = await availabilityService.getSlots({
      skuIds: skuIds.value,
      fulfillment: requestFulfillment,
      from: today,
      to: addDaysKey(today, Math.max(1, requestWindowDays) - 1),
      regionId: requestRegionId,
    })
    if (seq !== slotsSeq) return
    slots.value = result
    const current = draft.value
    if (current.slotId) {
      const found = result.find((slot) => slot.id === current.slotId)
      if (!found || found.status !== 'open' || found.remaining < 1) {
        current.slotId = ''
        slotNotice.value = '原来选择的时段已失效，已为你清空，请重新选择日期与时段。'
      } else {
        if (slotNotice.value.startsWith('原来选择的时段已失效')) slotNotice.value = ''
      }
    }
  } catch (err) {
    if (seq !== slotsSeq) return
    slots.value = []
    slotsError.value = getErrorMessage(err, '时段查询失败，请稍后再试')
  } finally {
    if (seq === slotsSeq) slotsLoading.value = false
  }
}

/* ------------------------------ 草稿与校验 ------------------------------ */
const touched = ref<Record<string, boolean>>({})
const serverErrors = ref<FieldErrors>({})
const submitAttempted = ref(false)
const submitting = ref(false)
/**
 * 未完成提交的幂等键：同一份内容重试时复用同一个 clientRequestId；
 * 商品、时段、联系人、地址、履约方式、协议等任何提交内容变化后更换。
 */
const pendingRequest = ref<{ id: string; signature: string } | null>(null)

function markTouched(field: string): void {
  if (!touched.value[field]) touched.value = { ...touched.value, [field]: true }
}

function clearServerError(field: string): void {
  if (!serverErrors.value[field]) return
  const next = { ...serverErrors.value }
  delete next[field]
  serverErrors.value = next
}

function clearServerErrors(): void {
  serverErrors.value = {}
}

function computeErrors(): FieldErrors {
  const current = draft.value
  const errors: FieldErrors = {}

  Object.assign(
    errors,
    validateContactFields({
      contactName: current.contactName,
      contactPhone: current.contactPhone,
    }),
  )

  if (options.value && !activeFulfillmentEnabled.value) {
    errors.fulfillment = noAvailableFulfillmentReason.value || '当前暂无可用的履约方式'
  }

  if (fulfillment.value === 'local_delivery') {
    const regionError = validateRegion(current.regionId, regions.value)
    if (regionError) errors.regionId = regionError
    const detailError = validateLocalDetail(current.localDetail)
    if (detailError) errors.localDetail = detailError
  } else if (fulfillment.value === 'express') {
    Object.assign(
      errors,
      validateExpressAddress({
        province: current.province,
        city: current.city,
        district: current.district,
        expressDetail: current.expressDetail,
      }),
    )
    const provinceError = validateProvince(current.province, expressProvinces.value)
    if (provinceError) errors.province = provinceError
  }

  if (!current.slotId) {
    errors.slot = fulfillment.value === 'express' ? '请选择预计发货日期' : '请选择预约日期与时段'
  }
  if (!current.agreementAccepted) {
    errors.agreement = '请先阅读并勾选同意下单说明'
  }
  return errors
}

const liveErrors = computed<FieldErrors>(() => computeErrors())

const displayErrors = computed<FieldErrors>(() => {
  const shown: FieldErrors = {}
  for (const [field, message] of Object.entries(liveErrors.value)) {
    if (touched.value[field] || submitAttempted.value) shown[field] = message
  }
  return { ...shown, ...serverErrors.value }
})

const fieldErrors = displayErrors

/* ------------------------------ 报价 ------------------------------ */
const quote = ref<Quote | null>(null)
const quoteLoading = ref(false)
const quoteError = ref<string | null>(null)
const quoteContext = ref('')
let quoteSeq = 0

const quoteContextKey = computed(() =>
  [
    channel.value,
    fulfillment.value,
    fulfillment.value === 'local_delivery' ? draft.value.regionId : '',
  ].join('|'),
)

const quoteReady = computed(() => {
  if (!options.value) return false
  if (!activeFulfillmentEnabled.value) return false
  if (fulfillment.value === 'local_delivery' && !region.value) return false
  return true
})

const validQuote = computed(() => {
  const current = quote.value
  if (!current) return null
  if (current.channel !== channel.value || current.fulfillment !== fulfillment.value) return null
  if (quoteContext.value !== quoteContextKey.value) return null
  return current
})

const quoteSlotIssue = computed(
  () =>
    validQuote.value?.issues.find(
      (issue) => issue.field === 'slot' && issue.code !== 'SLOT_REQUIRED',
    )?.message ?? '',
)
const slotError = computed(() => displayErrors.value.slot || quoteSlotIssue.value)

function buildDraft(): CheckoutDraft {
  const current = draft.value
  const currentFulfillment = fulfillment.value
  const payload: CheckoutDraft = {
    channel: channel.value,
    fulfillment: currentFulfillment,
    items: cartItems.value.map((item) => ({
      skuId: item.skuId,
      quantity: item.quantity,
      customizations: { ...item.customizations },
    })),
    slotId: current.slotId || undefined,
    regionId: currentFulfillment === 'local_delivery' ? current.regionId : undefined,
    contact: { name: current.contactName.trim(), phone: current.contactPhone.trim() },
    address:
      currentFulfillment === 'local_delivery'
        ? { regionId: current.regionId, detail: current.localDetail.trim() }
        : currentFulfillment === 'express'
          ? {
              province: current.province.trim(),
              city: current.city.trim(),
              district: current.district.trim(),
              detail: current.expressDetail.trim(),
            }
          : {},
    agreementAccepted: current.agreementAccepted,
  }
  return payload
}

/** 规范化提交内容用于生成幂等签名（不包含 clientRequestId 本身） */
function submissionSignature(payload: CheckoutDraft): string {
  const sortedCustomizations = (customizations: Record<string, string> | undefined) =>
    Object.keys(customizations ?? {})
      .sort()
      .map((key) => [key, customizations?.[key] ?? ''])
  return JSON.stringify({
    channel: payload.channel,
    fulfillment: payload.fulfillment,
    items: payload.items
      .map((item) => ({
        skuId: item.skuId,
        quantity: item.quantity,
        customizations: sortedCustomizations(item.customizations),
      }))
      .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))),
    slotId: payload.slotId ?? null,
    regionId: payload.regionId ?? null,
    contact: {
      name: payload.contact?.name ?? '',
      phone: payload.contact?.phone ?? '',
    },
    address: {
      regionId: payload.address?.regionId ?? null,
      province: payload.address?.province ?? null,
      city: payload.address?.city ?? null,
      district: payload.address?.district ?? null,
      detail: payload.address?.detail ?? null,
    },
    agreementAccepted: payload.agreementAccepted === true,
  })
}

const currentSubmissionSignature = computed(() => submissionSignature(buildDraft()))

async function refreshQuote(): Promise<void> {
  const seq = (quoteSeq += 1)
  if (!quoteReady.value) {
    quote.value = null
    quoteLoading.value = false
    quoteError.value = null
    quoteContext.value = ''
    return
  }
  quoteLoading.value = true
  quoteError.value = null
  const requestContext = quoteContextKey.value
  try {
    const result = await checkoutService.quote(buildDraft())
    if (seq !== quoteSeq) return
    quote.value = result
    quoteContext.value = requestContext
  } catch (err) {
    if (seq !== quoteSeq) return
    quoteError.value = getErrorMessage(err, '订单金额计算失败，请稍后重试')
  } finally {
    if (seq === quoteSeq) quoteLoading.value = false
  }
}

const scheduleKey = computed(() =>
  [
    options.value ? 'opts' : 'no-opts',
    windowDays.value,
    channel.value,
    fulfillment.value,
    fulfillment.value === 'local_delivery' ? draft.value.regionId : '',
    skuSignature.value,
  ].join('|'),
)

const quoteKey = computed(() =>
  [
    optionsStore.revision,
    channel.value,
    fulfillment.value,
    fulfillment.value === 'local_delivery' ? draft.value.regionId : '',
    draft.value.slotId,
    cartQtySignature.value,
  ].join('|'),
)

/* ------------------------ 按最新配置校正草稿与提示 ------------------------ */
function reconcileDraftWithOptions(): void {
  const opts = options.value
  if (!opts || submitting.value) return

  const currentChannel = channel.value
  const channelDraft = checkoutStore.getDraft(currentChannel)

  /* 同城配送片区：停用/缺失时自动切到首个可用片区并清空旧 slot */
  const localDraft = checkoutStore.getDraft('local')
  const regionList = regions.value
  if (regionList.length === 0) {
    if (localDraft.regionId || localDraft.slotId) {
      const hadSlot = !!localDraft.slotId
      localDraft.regionId = ''
      if (currentChannel === 'local' && localDraft.slotId) localDraft.slotId = ''
      regionNotice.value = '当前暂无可配送片区，同城配送暂不可用。'
      if (hadSlot && currentChannel === 'local' && localDraft.fulfillment === 'local_delivery') {
        slotNotice.value = '原配送片区已不可用，请重新选择日期与时段。'
      }
    }
  } else {
    const stillValid = regionList.some((item) => item.id === localDraft.regionId)
    if (!stillValid) {
      const previous = localDraft.regionId
      const first = regionList[0]
      localDraft.regionId = first.id
      if (previous) {
        regionNotice.value = `原配送片区已停用，已为你切换到「${first.name}」，请重新确认并选择时段。`
        if (localDraft.slotId) {
          localDraft.slotId = ''
          slotNotice.value = '配送片区已变更，请重新选择日期与时段。'
        }
      } else {
        regionNotice.value = ''
      }
    } else if (regionNotice.value) {
      regionNotice.value = ''
    }
  }

  /* 全国寄送省份：停用/无效时清空并提示 */
  const expressDraft = checkoutStore.getDraft('express')
  const provinces = opts.express.provinces
  if (expressDraft.province && !provinces.includes(expressDraft.province)) {
    expressDraft.province = ''
    provinceNotice.value = '原选择的省份当前暂不支持寄送，已为你清空，请重新选择省份。'
  } else if (!expressDraft.province || provinces.includes(expressDraft.province)) {
    if (provinceNotice.value && (!expressDraft.province || provinces.includes(expressDraft.province))) {
      provinceNotice.value = ''
    }
  }

  /* 履约方式：当前草稿的履约方式已不可用时切到可选方式并提示 */
  const enabledForChannel = (id: Fulfillment): boolean => {
    if (!isFulfillmentAllowed(currentChannel, id)) return false
    if (id === 'pickup') return !!opts.store
    if (id === 'local_delivery') return opts.deliveryRegions.length > 0
    if (id === 'express') return provinces.length > 0
    return false
  }
  const previousFulfillment = channelDraft.fulfillment
  if (previousFulfillment && !enabledForChannel(previousFulfillment)) {
    const next = channelConfig.value.fulfillments.find((id) => enabledForChannel(id))
    if (next) {
      channelDraft.fulfillment = next
      if (channelDraft.slotId) {
        channelDraft.slotId = ''
        slotNotice.value = '履约方式已变更，请重新选择日期与时段。'
      }
      if (previousFulfillment === 'pickup' && next === 'local_delivery') {
        fulfillmentNotice.value = '门店信息暂未配置，到店自取暂不可用，已为你切换到同城配送。'
      } else if (previousFulfillment === 'local_delivery' && next === 'pickup') {
        fulfillmentNotice.value = '当前暂无可配送片区，同城配送暂不可用，已为你切换到到店自取。'
      } else {
        fulfillmentNotice.value = ''
      }
    } else {
      fulfillmentNotice.value = ''
    }
  } else if (fulfillmentNotice.value) {
    fulfillmentNotice.value = ''
  }
}

watch(
  scheduleKey,
  () => {
    void loadSlots()
  },
  { immediate: true },
)

watch(
  quoteKey,
  () => {
    void refreshQuote()
  },
  { immediate: true },
)

watch(
  () => options.value,
  () => {
    if (!options.value) {
      // 配置加载失败/清空时，同时作废旧 Quote 与旧时段，避免残留上一份配置结果
      quoteSeq += 1
      quote.value = null
      quoteLoading.value = false
      quoteError.value = null
      quoteContext.value = ''
      slotsSeq += 1
      slots.value = []
      slotsLoading.value = false
      slotsError.value = null
      return
    }
    reconcileDraftWithOptions()
  },
  { flush: 'sync' },
)

watch(
  () => channel.value,
  () => {
    touched.value = {}
    serverErrors.value = {}
    submitAttempted.value = false
    pendingRequest.value = null
    slotNotice.value = ''
    fulfillmentNotice.value = ''
    regionNotice.value = ''
    provinceNotice.value = ''
    reconcileDraftWithOptions()
  },
)

watch(currentSubmissionSignature, (nextSignature) => {
  if (pendingRequest.value && pendingRequest.value.signature !== nextSignature) {
    pendingRequest.value = null
  }
})

/* ------------------------------ 交互处理 ------------------------------ */
const FIELD_IDS: Record<string, string> = {
  contactName: 'checkout-name',
  contactPhone: 'checkout-phone',
  regionId: 'checkout-region',
  localDetail: 'checkout-local-detail',
  province: 'checkout-province',
  city: 'checkout-city',
  district: 'checkout-district',
  expressDetail: 'checkout-express-detail',
  agreement: 'checkout-agreement',
}

function focusField(field: string): void {
  if (field === 'slot' || field === 'fulfillment' || field === 'cart') {
    const id =
      field === 'slot'
        ? 'checkout-slot-anchor'
        : field === 'fulfillment'
          ? 'checkout-fulfillment-anchor'
          : 'checkout-summary-anchor'
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    return
  }
  const target = document.getElementById(FIELD_IDS[field] ?? '')
  if (target) {
    target.scrollIntoView({ behavior: 'smooth', block: 'center' })
    target.focus({ preventScroll: true })
  }
}

function resetDraftErrors(): void {
  touched.value = {}
  serverErrors.value = {}
  submitAttempted.value = false
  pendingRequest.value = null
}

function onContactNameInput(event: Event): void {
  draft.value.contactName = (event.target as HTMLInputElement).value.slice(0, LIMITS.nameMaxLength)
  clearServerError('contactName')
}

function onPhoneInput(event: Event): void {
  const value = (event.target as HTMLInputElement).value.replace(/\D/g, '').slice(0, 11)
  draft.value.contactPhone = value
  clearServerError('contactPhone')
}

function onSimpleFieldInput(field: 'city' | 'district', event: Event): void {
  const value = (event.target as HTMLInputElement | HTMLSelectElement).value
  draft.value[field] = value
  clearServerError(field)
}

function onLocalDetailInput(event: Event): void {
  draft.value.localDetail = (event.target as HTMLTextAreaElement).value.slice(0, LIMITS.localDetailMax)
  clearServerError('localDetail')
}

function onExpressDetailInput(event: Event): void {
  draft.value.expressDetail = (event.target as HTMLInputElement).value.slice(
    0,
    LIMITS.expressDetailMax,
  )
  clearServerError('expressDetail')
}

function onBlurField(field: string): void {
  markTouched(field)
}

function selectFulfillment(next: Fulfillment): void {
  if (submitting.value) return
  if (!channelConfig.value.fulfillments.includes(next)) return
  if (next === fulfillment.value) return
  if (!isFulfillmentEnabled(next)) return
  const hadSlot = !!draft.value.slotId
  draft.value.fulfillment = next
  draft.value.slotId = ''
  slotNotice.value = hadSlot ? '已切换履约方式，请重新选择日期与时段。' : ''
  resetDraftErrors()
}

function onRegionChange(event: Event): void {
  if (submitting.value) return
  const value = (event.target as HTMLSelectElement).value
  if (!regions.value.some((item) => item.id === value)) return
  if (value === draft.value.regionId) return
  const hadSlot = !!draft.value.slotId
  draft.value.regionId = value
  draft.value.slotId = ''
  regionNotice.value = ''
  slotNotice.value = hadSlot ? '已切换配送片区，请重新选择日期与时段。' : ''
  clearServerError('regionId')
  clearServerError('slot')
}

function onProvinceChange(event: Event): void {
  const value = (event.target as HTMLSelectElement).value
  if (!expressProvinces.value.includes(value)) return
  draft.value.province = value
  provinceNotice.value = ''
  clearServerError('province')
}

function onSlotChange(value: string): void {
  draft.value.slotId = value
  slotNotice.value = ''
  markTouched('slot')
  clearServerError('slot')
}

function onAgreementChange(event: Event): void {
  draft.value.agreementAccepted = (event.target as HTMLInputElement).checked
  markTouched('agreement')
  clearServerError('agreement')
}

function fillDemoData(): void {
  if (submitting.value) return
  draft.value.contactName = '演示顾客'
  draft.value.contactPhone = '13800000000'
  if (fulfillment.value === 'local_delivery') {
    if (!regions.value.some((item) => item.id === draft.value.regionId)) {
      draft.value.regionId = regions.value[0]?.id ?? ''
    }
    draft.value.localDetail = '演示路 8 号 2 单元 101 室（虚构地址）'
  } else if (fulfillment.value === 'express') {
    const provinces = expressProvinces.value
    const preferred = provinces.includes('陕西省') ? '陕西省' : (provinces[0] ?? '')
    draft.value.province = preferred
    draft.value.city = preferred === '陕西省' ? '西安市' : '示例市'
    draft.value.district = '演示区'
    draft.value.expressDetail = '演示路 8 号 2 单元 101 室（虚构地址）'
    provinceNotice.value = ''
  }
  clearServerErrors()
  resetDraftErrors()
  ui.notify({
    message: '已填入演示信息（虚构示例），请继续选择时段并勾选同意说明',
    tone: 'info',
    duration: 2800,
  })
}

/* ------------------------------ 提交资格与提交 ------------------------------ */
const canSubmit = computed(() => {
  if (submitting.value) return false
  if (cartStore.isEmpty) return false
  if (!options.value || !optionsStore.loaded || optionsStore.loading) return false
  if (!activeFulfillmentEnabled.value) return false
  if (fulfillment.value === 'local_delivery' && !region.value) return false
  if (!scheduleReady.value) return false
  if (slotsLoading.value || slotsError.value) return false
  if (!validQuote.value || quoteLoading.value || quoteError.value) return false
  if (!validQuote.value.eligible) return false
  return Object.keys(liveErrors.value).length === 0
})

const summaryDisabled = computed(() => !canSubmit.value)

const disabledReason = computed(() => {
  if (submitting.value || cartStore.isEmpty) return ''
  if (optionsStore.error) return '结算配置加载失败，请重新加载配置'
  if (!options.value) return '正在加载结算配置…'
  if (optionsStore.loading) return '正在刷新结算配置…'
  if (!activeFulfillmentEnabled.value) {
    return noAvailableFulfillmentReason.value || '当前暂无可用的履约方式'
  }
  if (fulfillment.value === 'local_delivery' && !region.value) return '请选择有效的配送片区'
  if (quoteError.value) return '订单金额计算失败，请点击摘要中的「重新计算」'
  if (!validQuote.value || quoteLoading.value) return '正在核对商品、时段与金额…'
  const errors = liveErrors.value
  if (errors.contactName || errors.contactPhone) return '请先完善联系人姓名与手机号'
  if (errors.regionId) return errors.regionId
  if (errors.localDetail || errors.expressDetail || errors.province || errors.city || errors.district) {
    return '请完善配送 / 收件地址（详细地址至少 5 个字）'
  }
  if (errors.slot || !draft.value.slotId) {
    return fulfillment.value === 'express' ? '请选择预计发货日期' : '请选择预约日期与时段'
  }
  if (slotsError.value) return '时段尚未加载成功，请重新查询时段'
  const blocking = validQuote.value.issues.find((issue) => issue.code !== 'SLOT_REQUIRED')
  if (blocking) return blocking.message
  if (!validQuote.value.eligible) return '订单暂不满足提交条件，请检查购物袋与时段'
  if (errors.agreement || !draft.value.agreementAccepted) return '请阅读并勾选同意下单说明'
  return ''
})

const submitLabel = computed(() =>
  validQuote.value && !quoteError.value ? `提交订单 · ${formatMoney(validQuote.value.totalCents)}` : '提交订单',
)

function applyQuoteIssues(result: Quote): void {
  const next: FieldErrors = {}
  for (const issue of result.issues) {
    if (issue.field === 'slot' && issue.code !== 'SLOT_REQUIRED') next.slot = issue.message
    if (issue.field === 'regionId') next.regionId = issue.message
  }
  if (Object.keys(next).length) serverErrors.value = { ...serverErrors.value, ...next }
  if (result.issues.some((issue) => issue.code === 'SLOT_INVALID' || issue.code === 'SLOT_UNAVAILABLE')) {
    void loadSlots()
  }
}

async function handleSubmit(): Promise<void> {
  if (submitting.value) return
  submitAttempted.value = true

  if (cartStore.isEmpty) {
    ui.notify({ message: '购物袋还是空的，请先挑选商品', tone: 'warn' })
    return
  }

  const errors = computeErrors()
  if (Object.keys(errors).length > 0) {
    serverErrors.value = { ...serverErrors.value, ...errors }
    const nextTouched: Record<string, boolean> = { ...touched.value }
    Object.keys(errors).forEach((field) => {
      nextTouched[field] = true
    })
    touched.value = nextTouched
    const firstField = [
      'contactName',
      'contactPhone',
      'fulfillment',
      'regionId',
      'localDetail',
      'province',
      'city',
      'district',
      'expressDetail',
      'slot',
      'agreement',
    ].find((field) => errors[field])
    if (firstField) focusField(firstField)
    ui.notify({ message: '请先完善标红的结算信息', tone: 'warn' })
    return
  }

  if (submitting.value) return
  submitting.value = true

  try {
    const basePayload = buildDraft()
    const signature = submissionSignature(basePayload)
    if (!pendingRequest.value || pendingRequest.value.signature !== signature) {
      pendingRequest.value = { id: createRequestId(), signature }
    }
    const payload: CheckoutDraft = {
      ...basePayload,
      clientRequestId: pendingRequest.value.id,
    }

    // 提交时再次调用报价，确认价格、时段与资格仍然有效
    const freshQuote = await checkoutService.quote(basePayload)
    quote.value = freshQuote
    if (!freshQuote.eligible || freshQuote.issues.length > 0) {
      applyQuoteIssues(freshQuote)
      const firstIssue =
        freshQuote.issues.find((issue) => issue.code !== 'SLOT_REQUIRED') ?? freshQuote.issues[0]
      if (firstIssue?.field) focusField(firstIssue.field)
      ui.notify({
        message: firstIssue?.message ?? '订单信息有变化，请检查后重试',
        tone: 'error',
        duration: 3600,
      })
      return
    }

    // 创建订单（后端再次校验、预占并基于 clientRequestId 幂等）
    const order = await orderService.create(payload)

    // 只有在服务端成功创建订单后，才清空当前通道的购物袋与草稿
    cartStore.clearCurrent()
    checkoutStore.resetDraft(channel.value)
    pendingRequest.value = null
    submitAttempted.value = false
    touched.value = {}
    serverErrors.value = {}
    ui.notify({ message: '订单已提交，请在预占到期前完成支付', tone: 'success' })
    await router.push({ name: 'order-detail', params: { orderNo: order.orderNo } })
  } catch (err) {
    if (isServiceError(err)) {
      const field = err.field ?? ''
      if (field && field !== 'orderNo') {
        serverErrors.value = { ...serverErrors.value, [field]: err.message }
        markTouched(field)
        focusField(field)
      }
      ui.notify({ message: err.message, tone: 'error', duration: 3600 })
    } else {
      ui.notify({
        message: getErrorMessage(err, '提交失败，请稍后再试'),
        tone: 'error',
        duration: 3600,
      })
    }
  } finally {
    submitting.value = false
  }
}

/* ------------------------------ 其他导航 ------------------------------ */
function retrySummary(): void {
  if (optionsStore.error && !options.value) {
    void optionsStore.refresh()
    return
  }
  void refreshQuote()
}

function goBack(): void {
  if (window.history.length > 1) router.back()
  else void router.push('/')
}

async function goShop(): Promise<void> {
  await router.push({ path: '/', hash: '#products' })
}

/* ------------------------ 进入 / 重新聚焦时刷新配置 ------------------------ */
function refreshOptionsOnFocus(): void {
  void optionsStore.refresh()
}

function onVisibilityChange(): void {
  if (document.visibilityState === 'visible') {
    void optionsStore.refresh()
  }
}

onMounted(() => {
  void optionsStore.refresh()
  window.addEventListener('focus', refreshOptionsOnFocus)
  document.addEventListener('visibilitychange', onVisibilityChange)
})

onBeforeUnmount(() => {
  window.removeEventListener('focus', refreshOptionsOnFocus)
  document.removeEventListener('visibilitychange', onVisibilityChange)
})
</script>

<template>
  <div class="page-shell checkout-page">
    <div class="container">
      <div class="checkout-topbar">
        <nav class="breadcrumb" aria-label="面包屑导航">
          <RouterLink to="/">首页</RouterLink>
          <span class="breadcrumb__sep" aria-hidden="true">/</span>
          <span class="breadcrumb__current" aria-current="page">确认订单</span>
        </nav>
        <button type="button" class="btn btn--link btn--sm checkout-back" @click="goBack">
          <AppIcon name="arrow-left" :size="15" />
          <span>返回上一页</span>
        </button>
      </div>

      <header class="checkout-head">
        <div class="checkout-head__copy">
          <p class="eyebrow">确认订单</p>
          <h1 class="page-title">确认你的心意</h1>
          <p class="page-desc">
            核对商品与定制内容，填写联系与履约信息。返回上一页或刷新后，已填写的有效草稿会保留在本机；提交订单后服务端会预占时段与库存，超时未支付将自动取消并释放预占。
          </p>
        </div>
        <ol class="checkout-steps" aria-label="下单步骤">
          <li class="is-done"><span>1</span>购物袋</li>
          <li class="is-active" aria-current="step"><span>2</span>填写信息</li>
          <li><span>3</span>提交订单</li>
        </ol>
      </header>

      <!-- 当前通道购物袋为空 -->
      <section v-if="cartStore.isEmpty" class="panel checkout-empty">
        <EmptyState
          icon="bag"
          :title="`「${channelConfig.label}」购物袋还是空的`"
          :description="`订单只会结算当前通道的购物袋。${channel === 'express' ? '全国寄送通道仅提供适合常温运输的烘焙好物。' : '西安鲜作通道支持到店自取或西安同城配送。'}切换到另一个通道不会合并购物袋。`"
        >
          <button type="button" class="btn btn--wheat btn--lg" @click="goShop">
            <AppIcon name="cupcake" :size="18" />
            <span>去挑选{{ channelConfig.label }}商品</span>
          </button>
          <RouterLink to="/orders" class="btn btn--ghost btn--lg">查看我的订单</RouterLink>
        </EmptyState>
      </section>

      <div v-else class="checkout-layout">
        <form id="checkout-form" class="checkout-main" novalidate @submit.prevent="handleSubmit">
          <!-- 公共结算配置加载 / 失败状态：不回退旧静态配置 -->
          <section
            v-if="optionsStore.error && !options"
            class="panel checkout-card checkout-options-state"
            aria-label="结算配置加载失败"
          >
            <ErrorState
              compact
              title="结算配置没有加载出来"
              :message="optionsStore.error"
              retry-label="重新加载配置"
              @retry="optionsStore.refresh()"
            />
          </section>
          <section
            v-else-if="!options"
            class="panel checkout-card checkout-options-state"
            role="status"
            aria-live="polite"
          >
            <AppSpinner :size="20" label="正在加载结算配置…" />
            <p class="checkout-options-state__text">
              正在读取门店、配送片区、寄送省份、满减与取消说明等公共结算配置…
            </p>
          </section>

          <template v-else>
          <!-- 当前通道提示 -->
          <div class="checkout-channel" :class="`checkout-channel--${channel}`" aria-live="polite">
            <span class="checkout-channel__icon">
              <AppIcon :name="channelConfig.icon" :size="19" />
            </span>
            <div class="checkout-channel__copy">
              <p class="checkout-channel__line">
                <strong>{{ channelConfig.eyebrow }}</strong>
                <span>共 {{ cartStore.count }} 件 · 商品小计 {{ formatMoney(cartStore.subtotalCents) }}</span>
              </p>
              <p class="checkout-channel__desc">
                {{
                  channel === 'express'
                    ? EXPRESS_SCOPE_TEXT + '；鲜作蛋糕不会进入本订单。'
                    : '支持到店自取或西安同城配送；订单只包含西安鲜作通道商品。'
                }}
              </p>
              <p v-if="currentPromotion" class="checkout-channel__promo">
                <AppIcon name="sparkles" :size="14" />
                <span>当前优惠：{{ currentPromotion.label }}（实际优惠以右侧服务端试算为准）</span>
              </p>
            </div>
          </div>

          <!-- 01 联系人 -->
          <section class="panel checkout-card" aria-labelledby="contact-title">
            <header class="checkout-card__head">
              <div class="checkout-card__heading">
                <span class="step-num" aria-hidden="true">01</span>
                <div>
                  <h2 id="contact-title" class="checkout-card__title">联系人信息</h2>
                  <p class="checkout-card__sub">
                    {{
                      fulfillment === 'pickup'
                        ? '到店取餐时用于核对预约信息'
                        : fulfillment === 'express'
                          ? '用于快递面单与联系'
                          : '配送到达前用于联系'
                    }}
                  </p>
                </div>
              </div>
              <button
                type="button"
                class="btn btn--soft btn--sm"
                :disabled="submitting"
                data-testid="fill-demo"
                @click="fillDemoData"
              >
                <AppIcon name="sparkles" :size="15" />
                <span>填入演示信息</span>
              </button>
            </header>

            <div class="form-grid">
              <div class="field">
                <label class="field__label" for="checkout-name">
                  {{ contactLabel }}
                  <span class="field__req" aria-hidden="true">*</span>
                </label>
                <input
                  id="checkout-name"
                  class="input"
                  type="text"
                  :value="draft.contactName"
                  :maxlength="LIMITS.nameMaxLength"
                  autocomplete="name"
                  :placeholder="`请填写${contactLabel}姓名（演示）`"
                  :disabled="submitting"
                  :aria-invalid="!!fieldErrors.contactName"
                  :aria-describedby="fieldErrors.contactName ? 'checkout-name-error' : undefined"
                  @input="onContactNameInput"
                  @blur="onBlurField('contactName')"
                />
                <p v-if="fieldErrors.contactName" id="checkout-name-error" class="field__error" role="alert">
                  <AppIcon name="circle-alert" :size="14" />
                  <span>{{ fieldErrors.contactName }}</span>
                </p>
              </div>

              <div class="field">
                <label class="field__label" for="checkout-phone">
                  手机号
                  <span class="field__req" aria-hidden="true">*</span>
                </label>
                <input
                  id="checkout-phone"
                  class="input"
                  type="tel"
                  inputmode="numeric"
                  :value="draft.contactPhone"
                  :maxlength="11"
                  autocomplete="tel"
                  placeholder="11 位手机号（演示信息）"
                  :disabled="submitting"
                  :aria-invalid="!!fieldErrors.contactPhone"
                  :aria-describedby="fieldErrors.contactPhone ? 'checkout-phone-error' : 'checkout-phone-hint'"
                  @input="onPhoneInput"
                  @blur="onBlurField('contactPhone')"
                />
                <p v-if="fieldErrors.contactPhone" id="checkout-phone-error" class="field__error" role="alert">
                  <AppIcon name="circle-alert" :size="14" />
                  <span>{{ fieldErrors.contactPhone }}</span>
                </p>
                <p v-else id="checkout-phone-hint" class="field__hint">
                  仅用于本次下单联系，不会发送短信或拨打。
                </p>
              </div>
            </div>
          </section>

          <!-- 02 履约方式 -->
          <section
            id="checkout-fulfillment-anchor"
            class="panel checkout-card"
            aria-labelledby="fulfillment-title"
          >
            <header class="checkout-card__head">
              <div class="checkout-card__heading">
                <span class="step-num" aria-hidden="true">02</span>
                <div>
                  <h2 id="fulfillment-title" class="checkout-card__title">履约方式</h2>
                  <p class="checkout-card__sub">
                    当前为「{{ channelConfig.label }}」通道，仅可选择该通道支持的履约方式
                  </p>
                </div>
              </div>
            </header>

            <div class="fulfil-options" role="radiogroup" aria-labelledby="fulfillment-title">
              <label
                v-for="option in fulfillmentOptions"
                :key="option.id"
                class="fulfil-option"
                :class="{
                  'is-selected': fulfillment === option.id && isFulfillmentEnabled(option.id),
                  'is-disabled': !isFulfillmentEnabled(option.id),
                }"
                :aria-disabled="!isFulfillmentEnabled(option.id)"
                :data-fulfillment="option.id"
              >
                <input
                  class="sr-only"
                  type="radio"
                  name="fulfillment"
                  :value="option.id"
                  :checked="fulfillment === option.id && isFulfillmentEnabled(option.id)"
                  :disabled="submitting || !isFulfillmentEnabled(option.id)"
                  @change="selectFulfillment(option.id)"
                />
                <span class="fulfil-option__icon"><AppIcon :name="option.icon" :size="21" /></span>
                <span class="fulfil-option__body">
                  <span class="fulfil-option__top">
                    <strong>{{ option.label }}</strong>
                    <span
                      class="badge"
                      :class="isFulfillmentEnabled(option.id) ? 'badge--wheat-soft' : 'badge--surface'"
                    >
                      {{ isFulfillmentEnabled(option.id) ? fulfillmentBadge[option.id] : '暂不可用' }}
                    </span>
                  </span>
                  <small v-if="!isFulfillmentEnabled(option.id)">
                    {{ fulfillmentDisabledReason(option.id) }}
                  </small>
                  <small v-else>{{ option.description }}</small>
                </span>
                <span class="fulfil-option__dot" aria-hidden="true" />
              </label>
            </div>
            <div
              v-if="fulfillmentNotice"
              class="notice notice--warn checkout-inline-notice"
              role="status"
            >
              <AppIcon name="info" :size="16" class="notice__icon" />
              <span>{{ fulfillmentNotice }}</span>
            </div>
            <div
              v-if="noAvailableFulfillmentReason"
              class="notice notice--warn checkout-inline-notice"
              role="alert"
            >
              <AppIcon name="info" :size="16" class="notice__icon" />
              <span>{{ noAvailableFulfillmentReason }}</span>
            </div>
            <p v-if="fieldErrors.fulfillment" class="field__error checkout-field-error" role="alert">
              <AppIcon name="circle-alert" :size="14" />
              <span>{{ fieldErrors.fulfillment }}</span>
            </p>

            <!-- 西安到店自取：门店来自 /checkout/options -->
            <div
              v-if="fulfillment === 'pickup' && optionsStore.store"
              class="store-card"
              data-testid="store-card"
            >
              <div class="store-card__head">
                <span class="store-card__icon"><AppIcon name="store" :size="22" /></span>
                <div>
                  <h3 class="store-card__name">{{ optionsStore.store.name }}</h3>
                  <span class="badge badge--surface">当前自取门店</span>
                </div>
              </div>
              <dl class="store-card__list">
                <div>
                  <dt><AppIcon name="pin" :size="15" /> 门店地址</dt>
                  <dd>{{ optionsStore.store.address }}</dd>
                </div>
                <div>
                  <dt><AppIcon name="clock" :size="15" /> 营业时间</dt>
                  <dd>
                    {{ optionsStore.store.hours }}
                    <template v-if="optionsStore.store.closedNote">
                      · {{ optionsStore.store.closedNote }}
                    </template>
                  </dd>
                </div>
                <div>
                  <dt><AppIcon name="phone" :size="15" /> 联系电话</dt>
                  <dd>{{ optionsStore.store.phone }}</dd>
                </div>
              </dl>
              <p class="store-card__note">
                <AppIcon name="info" :size="14" />
                <span>
                  门店信息来自服务端公共结算配置；商品金额、运费与预占以提交时的服务端试算和订单为准。
                </span>
              </p>
            </div>

            <!-- 西安同城配送 -->
            <div
              v-else-if="fulfillment === 'local_delivery' && regions.length"
              class="address-block"
            >
              <div class="form-grid">
                <div class="field">
                  <label class="field__label" for="checkout-region">
                    配送片区
                    <span class="field__req" aria-hidden="true">*</span>
                  </label>
                  <div class="select-wrap">
                    <select
                      id="checkout-region"
                      class="select"
                      :value="region ? draft.regionId : ''"
                      :disabled="submitting"
                      :aria-invalid="!!fieldErrors.regionId"
                      aria-describedby="checkout-region-hint"
                      @change="onRegionChange"
                      @blur="onBlurField('regionId')"
                    >
                      <option value="" disabled>请选择配送片区</option>
                      <option v-for="item in regions" :key="item.id" :value="item.id">
                        {{ item.name }} · 配送费 {{ formatMoney(item.feeCents) }}
                      </option>
                    </select>
                    <AppIcon name="chevron-down" :size="18" class="select-wrap__arrow" />
                  </div>
                  <p v-if="fieldErrors.regionId" class="field__error" role="alert">
                    <AppIcon name="circle-alert" :size="14" />
                    <span>{{ fieldErrors.regionId }}</span>
                  </p>
                  <p
                    v-if="regionNotice"
                    class="field__hint field__hint--notice"
                    role="status"
                  >
                    {{ regionNotice }}
                  </p>
                  <p id="checkout-region-hint" class="field__hint">
                    <template v-if="region">
                      {{ region.description }}。当前片区展示配送费
                      {{ formatMoney(region.feeCents) }}；最终运费、优惠与总额以服务端试算为准，时段余量以时段查询结果为准。
                    </template>
                    <template v-else>
                      请选择配送片区；最终运费、优惠与总额以服务端试算为准。
                    </template>
                  </p>
                </div>

                <div class="field">
                  <label class="field__label" for="checkout-local-detail">
                    详细地址
                    <span class="field__req" aria-hidden="true">*</span>
                  </label>
                  <textarea
                    id="checkout-local-detail"
                    class="textarea"
                    rows="3"
                    :value="draft.localDetail"
                    :maxlength="LIMITS.localDetailMax"
                    :disabled="submitting"
                    placeholder="例如：演示路 8 号 2 单元 101 室（虚构地址）"
                    :aria-invalid="!!fieldErrors.localDetail"
                    :aria-describedby="fieldErrors.localDetail ? 'checkout-local-detail-error' : 'checkout-local-detail-hint'"
                    @input="onLocalDetailInput"
                    @blur="onBlurField('localDetail')"
                  />
                  <p
                    v-if="fieldErrors.localDetail"
                    id="checkout-local-detail-error"
                    class="field__error"
                    role="alert"
                  >
                    <AppIcon name="circle-alert" :size="14" />
                    <span>{{ fieldErrors.localDetail }}</span>
                  </p>
                  <p v-else id="checkout-local-detail-hint" class="field__hint">
                    请写清楼栋、单元或门牌，5–80 个字。配送片区以当前可用列表为准。
                  </p>
                </div>
              </div>
            </div>

            <!-- 全国寄送地址 -->
            <div
              v-else-if="fulfillment === 'express' && expressOptions"
              class="address-block"
            >
              <div class="notice notice--green express-banner">
                <AppIcon name="truck" :size="17" class="notice__icon" />
                <span>
                  <strong>{{ EXPRESS_SCOPE_TEXT }}</strong>。
                  <template v-if="expressProvinces.length">
                    运费标准：{{ expressOptions.shippingLabel }}
                    {{ formatMoney(expressOptions.shippingFeeCents) }}；{{ expressOptions.shipNote }}
                  </template>
                  <template v-else>当前暂无可寄送省份。</template>
                  运费与优惠以右侧服务端实时试算为准；预计发货日期在下方选择，不承诺固定到达日。
                </span>
              </div>
              <div class="form-grid address-grid">
                <div class="field">
                  <label class="field__label" for="checkout-province">
                    省份 <span class="field__req" aria-hidden="true">*</span>
                  </label>
                  <div class="select-wrap">
                    <select
                      id="checkout-province"
                      class="select"
                      :value="provinceSelectValue"
                      :disabled="submitting || !expressProvinces.length"
                      :aria-invalid="!!fieldErrors.province"
                      @change="onProvinceChange"
                      @blur="onBlurField('province')"
                    >
                      <option value="" disabled>请选择省份</option>
                      <option v-for="province in expressProvinces" :key="province" :value="province">
                        {{ province }}
                      </option>
                    </select>
                    <AppIcon name="chevron-down" :size="18" class="select-wrap__arrow" />
                  </div>
                  <p v-if="fieldErrors.province" class="field__error" role="alert">
                    <AppIcon name="circle-alert" :size="14" />
                    <span>{{ fieldErrors.province }}</span>
                  </p>
                  <p
                    v-if="provinceNotice"
                    class="field__hint field__hint--notice"
                    role="status"
                  >
                    {{ provinceNotice }}
                  </p>
                </div>

                <div class="field">
                  <label class="field__label" for="checkout-city">
                    城市 <span class="field__req" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="checkout-city"
                    class="input"
                    type="text"
                    :value="draft.city"
                    :maxlength="LIMITS.cityMax"
                    :disabled="submitting"
                    placeholder="例如：演示市"
                    autocomplete="address-level2"
                    :aria-invalid="!!fieldErrors.city"
                    @input="onSimpleFieldInput('city', $event)"
                    @blur="onBlurField('city')"
                  />
                  <p v-if="fieldErrors.city" class="field__error" role="alert">
                    <AppIcon name="circle-alert" :size="14" />
                    <span>{{ fieldErrors.city }}</span>
                  </p>
                </div>

                <div class="field">
                  <label class="field__label" for="checkout-district">
                    区 / 县 <span class="field__req" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="checkout-district"
                    class="input"
                    type="text"
                    :value="draft.district"
                    :maxlength="LIMITS.districtMax"
                    :disabled="submitting"
                    placeholder="例如：演示区"
                    autocomplete="address-level3"
                    :aria-invalid="!!fieldErrors.district"
                    @input="onSimpleFieldInput('district', $event)"
                    @blur="onBlurField('district')"
                  />
                  <p v-if="fieldErrors.district" class="field__error" role="alert">
                    <AppIcon name="circle-alert" :size="14" />
                    <span>{{ fieldErrors.district }}</span>
                  </p>
                </div>

                <div class="field field--full">
                  <label class="field__label" for="checkout-express-detail">
                    详细地址 <span class="field__req" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="checkout-express-detail"
                    class="input"
                    type="text"
                    :value="draft.expressDetail"
                    :maxlength="LIMITS.expressDetailMax"
                    :disabled="submitting"
                    placeholder="街道、楼栋、门牌号（请使用虚构演示地址）"
                    autocomplete="street-address"
                    :aria-invalid="!!fieldErrors.expressDetail"
                    @input="onExpressDetailInput"
                    @blur="onBlurField('expressDetail')"
                  />
                  <p v-if="fieldErrors.expressDetail" class="field__error" role="alert">
                    <AppIcon name="circle-alert" :size="14" />
                    <span>{{ fieldErrors.expressDetail }}</span>
                  </p>
                  <p v-else class="field__hint">
                    详细地址 5–100 个字。全国寄送仅提供常温好物，不提供冷链，也不承诺到达日期。
                  </p>
                </div>
              </div>
            </div>
          </section>

          <!-- 03 日期与时段 -->
          <section id="checkout-slot-anchor" class="panel checkout-card" aria-labelledby="slot-title">
            <header class="checkout-card__head">
              <div class="checkout-card__heading">
                <span class="step-num" aria-hidden="true">03</span>
                <div>
                  <h2 id="slot-title" class="checkout-card__title">{{ fulfillmentConfig.scheduleTitle }}</h2>
                  <p class="checkout-card__sub">
                    {{ fulfillmentConfig.scheduleHint }}
                    <template v-if="windowDays > 0">
                      当前可查询未来 {{ windowDays }} 天的可预约时段，余量与状态以服务端返回为准。
                    </template>
                    <template v-else>余量与状态以服务端返回为准。</template>
                  </p>
                </div>
              </div>
            </header>

            <SlotPicker
              :slots="slots"
              :model-value="draft.slotId"
              :fulfillment="fulfillment"
              :loading="slotsLoading"
              :load-error="slotsError"
              :error="slotError"
              :disabled="submitting"
              :notice="slotNotice"
              :window-days="windowDays"
              :reservation-minutes="reservationMinutes"
              @update:model-value="onSlotChange"
              @retry="loadSlots"
            />
          </section>

          <!-- 04 确认与说明 -->
          <section class="panel checkout-card" aria-labelledby="confirm-title">
            <header class="checkout-card__head">
              <div class="checkout-card__heading">
                <span class="step-num" aria-hidden="true">04</span>
                <div>
                  <h2 id="confirm-title" class="checkout-card__title">确认与说明</h2>
                  <p class="checkout-card__sub">勾选同意后才能提交订单</p>
                </div>
              </div>
            </header>

            <div class="agreement-box" :class="{ 'has-error': !!fieldErrors.agreement }">
              <label class="checkbox agreement-check">
                <input
                  id="checkout-agreement"
                  type="checkbox"
                  :checked="draft.agreementAccepted"
                  :disabled="submitting"
                  :aria-invalid="!!fieldErrors.agreement"
                  aria-describedby="checkout-agreement-hint"
                  @change="onAgreementChange"
                />
                <span class="checkbox__box" aria-hidden="true" />
                <span class="checkbox__text">
                  我已阅读并同意<strong>《下单说明》</strong>：商品、金额与可预约时段以服务端返回为准；提交订单后服务端会预占所选时段与商品库存（预占时长
                  {{ reservationMinutes }} 分钟，以订单预占到期时间为准），请在预占到期前完成支付，超时未支付订单将自动取消并释放预占。
                </span>
              </label>
              <p
                v-if="!draft.agreementAccepted"
                id="checkout-agreement-hint"
                class="field__error agreement-box__error"
                role="status"
              >
                <AppIcon name="circle-alert" :size="14" />
                <span>{{ fieldErrors.agreement || '请阅读并勾选同意下单说明后再提交订单' }}</span>
              </p>
              <p v-else id="checkout-agreement-hint" class="field__hint agreement-box__hint">
                已勾选，核对无误后即可提交订单。
              </p>
            </div>

            <div class="policy-box">
              <h3 class="policy-box__title">
                <AppIcon name="shield" :size="17" />
                <span>取消与退款说明</span>
              </h3>
              <p class="policy-box__text">{{ optionsStore.cancellation?.full }}</p>
            </div>
          </section>

          <button type="submit" class="sr-only" tabindex="-1" aria-hidden="true">提交订单</button>
          </template>
        </form>

        <div id="checkout-summary-anchor" class="checkout-aside">
          <CheckoutSummary
            :quote="validQuote"
            :loading="quoteLoading || optionsStore.loading || (!!quote && !validQuote)"
            :error="quoteError || (optionsStore.error ? `结算配置加载失败：${optionsStore.error}` : null)"
            :submitting="submitting"
            :disabled="summaryDisabled"
            :submit-label="submitLabel"
            :disabled-reason="disabledReason"
            :channel-label="channelConfig.label"
            :fulfillment-label="fulfillmentConfig.label"
            :reservation-minutes="reservationMinutes || null"
            @submit="handleSubmit"
            @retry-quote="retrySummary"
          />
          <p class="checkout-aside__brand">
            <AppIcon name="leaf" :size="15" />
            <span>{{ BRAND.name }} · {{ BRAND.slogan }} · 订单与金额由服务端结算与保存</span>
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.checkout-page {
  padding-top: 14px;
}
.checkout-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}
.checkout-topbar .breadcrumb {
  margin-bottom: 0;
}
.checkout-back {
  gap: 4px;
  text-decoration: none;
}
.checkout-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px 26px;
  flex-wrap: wrap;
  margin-bottom: 22px;
}
.checkout-head__copy {
  min-width: 0;
  flex: 1 1 420px;
}
.checkout-steps {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 5px;
  border-radius: var(--radius-pill);
  background: rgba(253, 243, 230, 0.8);
  border: 1px solid var(--color-line);
  list-style: none;
}
.checkout-steps li {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 11px 4px 5px;
  border-radius: var(--radius-pill);
  font-size: 12.5px;
  font-weight: 700;
  color: var(--color-text-soft);
  white-space: nowrap;
}
.checkout-steps li span {
  width: 24px;
  height: 24px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: rgba(135, 82, 45, 0.12);
  font-family: var(--font-latin);
  font-size: 12px;
  font-weight: 800;
  color: var(--color-cocoa-700);
}
.checkout-steps li.is-done {
  color: var(--color-green-deep);
}
.checkout-steps li.is-done span {
  background: var(--color-green-soft);
  color: var(--color-green-deep);
}
.checkout-steps li.is-active {
  background: var(--color-cocoa);
  color: #fff9f1;
}
.checkout-steps li.is-active span {
  background: var(--color-wheat);
  color: var(--color-cocoa-ink);
}
.checkout-empty {
  padding: 22px;
  border-radius: 30px;
}
.checkout-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 372px;
  gap: 22px;
  align-items: start;
}
.checkout-main {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}
.checkout-aside {
  position: sticky;
  top: 96px;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.checkout-aside__brand {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font-size: 11.5px;
  line-height: 1.5;
  color: var(--color-text-soft);
  text-align: center;
}
.checkout-aside__brand .app-icon {
  flex: none;
  color: var(--color-green-deep);
}
.checkout-channel {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 15px;
  border-radius: 22px;
  background: linear-gradient(120deg, var(--color-wheat-pale), var(--color-logo-bg));
  border: 1px solid var(--color-line);
}
.checkout-channel--express {
  background: linear-gradient(120deg, var(--color-green-soft), #f8f7ee);
  border-color: rgba(95, 98, 56, 0.22);
}
.checkout-channel__icon {
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  flex: none;
  border-radius: 50%;
  background: var(--color-surface-strong);
  color: var(--color-cocoa);
  border: 1px solid var(--color-line);
}
.checkout-channel--express .checkout-channel__icon {
  color: var(--color-green-deep);
}
.checkout-channel__copy {
  min-width: 0;
}
.checkout-channel__line {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 3px 10px;
  line-height: 1.45;
}
.checkout-channel__line strong {
  font-family: var(--font-display);
  font-size: 16px;
  font-weight: 800;
  color: var(--color-cocoa-ink);
}
.checkout-channel__line span {
  font-size: 12.5px;
  font-weight: 700;
  color: var(--color-cocoa-700);
}
.checkout-channel__desc {
  margin-top: 2px;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}
.checkout-card {
  padding: 20px 22px 22px;
  border-radius: 28px;
  min-width: 0;
  scroll-margin-top: 96px;
}
.checkout-card__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px 14px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}
.checkout-card__heading {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  min-width: 0;
  flex: 1;
}
.step-num {
  flex: none;
  width: 32px;
  height: 32px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: var(--color-wheat-pale);
  color: var(--color-cocoa-700);
  font-family: var(--font-latin);
  font-size: 12px;
  font-weight: 800;
  margin-top: 1px;
}
.checkout-card__title {
  font-family: var(--font-display);
  font-size: 20px;
  font-weight: 800;
  line-height: 1.35;
  color: var(--color-cocoa-ink);
  overflow-wrap: anywhere;
}
.checkout-card__sub {
  margin-top: 2px;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}
.checkout-field-error {
  margin-top: 10px;
}
.checkout-options-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 26px 20px;
  text-align: center;
}
.checkout-options-state__text {
  max-width: 46ch;
  font-size: 13px;
  line-height: 1.7;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}
.checkout-channel__promo {
  margin-top: 4px;
  display: flex;
  align-items: flex-start;
  gap: 5px;
  font-size: 12.5px;
  font-weight: 700;
  line-height: 1.6;
  color: var(--color-cocoa-700);
  overflow-wrap: anywhere;
}
.checkout-channel__promo .app-icon {
  flex: none;
  margin-top: 2px;
  color: var(--color-wheat-strong);
}
.checkout-inline-notice {
  margin-top: 12px;
}
.field__hint--notice {
  color: var(--color-cocoa-700);
  font-weight: 700;
}

/* 履约方式 */
.fulfil-options {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
  gap: 10px;
}
.fulfil-option {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 13px;
  border-radius: 18px;
  border: 1.5px solid var(--color-line-strong);
  background: var(--color-surface-strong);
  cursor: pointer;
  transition:
    border-color 0.16s ease,
    background-color 0.16s ease,
    box-shadow 0.16s ease;
}
.fulfil-option:hover {
  border-color: var(--color-cocoa-300);
  background: var(--color-wheat-wash);
}
.fulfil-option.is-selected {
  border-color: var(--color-cocoa);
  background: var(--color-wheat-wash);
  box-shadow: inset 0 0 0 1px var(--color-cocoa);
}
.fulfil-option.is-disabled,
.fulfil-option.is-disabled:hover {
  cursor: not-allowed;
  border-style: dashed;
  border-color: var(--color-line-strong);
  background: #f3ece3;
  opacity: 0.78;
  box-shadow: none;
}
.fulfil-option.is-disabled .fulfil-option__icon {
  background: #eadfd2;
  color: #7a6654;
}
.fulfil-option:has(input:focus-visible) {
  outline: 3px solid var(--color-cocoa);
  outline-offset: 2px;
}
.fulfil-option__icon {
  width: 40px;
  height: 40px;
  display: grid;
  place-items: center;
  flex: none;
  border-radius: 14px;
  background: var(--color-wheat-pale);
  color: var(--color-cocoa);
}
.fulfil-option__body {
  flex: 1;
  min-width: 0;
}
.fulfil-option__top {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px 7px;
}
.fulfil-option__top .badge {
  max-width: 100%;
  white-space: normal;
  overflow-wrap: anywhere;
  text-align: left;
}
.fulfil-option__top strong {
  font-size: 15px;
  font-weight: 800;
  color: var(--color-cocoa-ink);
  line-height: 1.4;
}
.fulfil-option__body small {
  display: block;
  margin-top: 3px;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}
.fulfil-option__dot {
  position: relative;
  flex: none;
  width: 18px;
  height: 18px;
  margin-top: 3px;
  border-radius: 50%;
  border: 2px solid var(--color-field-border);
  background: var(--color-surface);
}
.fulfil-option.is-selected .fulfil-option__dot {
  border-color: var(--color-cocoa);
}
.fulfil-option.is-selected .fulfil-option__dot::after {
  content: '';
  position: absolute;
  inset: 3px;
  border-radius: 50%;
  background: var(--color-cocoa);
}
.store-card {
  margin-top: 14px;
  padding: 15px 16px 13px;
  border-radius: 20px;
  background: var(--color-logo-bg);
  border: 1px solid var(--color-line);
}
.store-card__head {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.store-card__icon {
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  flex: none;
  border-radius: 14px;
  background: var(--color-surface-strong);
  border: 1px solid var(--color-line);
  color: var(--color-cocoa);
}
.store-card__name {
  font-family: var(--font-display);
  font-size: 17px;
  font-weight: 800;
  color: var(--color-cocoa-ink);
  line-height: 1.4;
  margin-bottom: 3px;
}
.store-card__list {
  margin: 12px 0 0;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}
.store-card__list > div {
  padding: 9px 10px;
  border-radius: 13px;
  background: rgba(255, 249, 241, 0.86);
  border: 1px solid var(--color-line);
  min-width: 0;
}
.store-card__list dt {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11.5px;
  font-weight: 800;
  letter-spacing: 0.04em;
  color: var(--color-green-deep);
}
.store-card__list dd {
  margin: 3px 0 0;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--color-cocoa-700);
  overflow-wrap: anywhere;
}
.store-card__note {
  margin-top: 10px;
  display: flex;
  align-items: flex-start;
  gap: 5px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}
.store-card__note .app-icon {
  flex: none;
  margin-top: 2px;
  color: var(--color-cocoa);
}
.address-block {
  margin-top: 16px;
}
.express-banner {
  margin-bottom: 14px;
}
.address-grid {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.address-grid .field--full {
  grid-column: 1 / -1;
}

/* 确认与说明 */
.agreement-box {
  padding: 13px 14px;
  border-radius: 18px;
  background: var(--color-logo-bg);
  border: 1.5px solid var(--color-line);
}
.agreement-box.has-error {
  border-color: var(--color-danger-line);
  background: #fff7f2;
}
.agreement-check .checkbox__text strong {
  color: var(--color-cocoa-700);
  font-weight: 800;
}
.agreement-box__error,
.agreement-box__hint {
  margin-top: 8px;
  padding-left: 34px;
}
.policy-box {
  margin-top: 14px;
  padding: 13px 15px;
  border-radius: 18px;
  background: var(--color-wheat-wash);
  border: 1px solid var(--color-line);
}
.policy-box__title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-family: var(--font-display);
  font-size: 14.5px;
  font-weight: 800;
  color: var(--color-cocoa-ink);
  line-height: 1.4;
}
.policy-box__title .app-icon {
  color: var(--color-cocoa);
}
.policy-box__text {
  margin-top: 6px;
  font-size: 13px;
  line-height: 1.85;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}

@media (max-width: 1020px) {
  .checkout-layout {
    grid-template-columns: minmax(0, 1fr) 340px;
    gap: 16px;
  }
  .store-card__list {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 900px) {
  .checkout-layout {
    grid-template-columns: minmax(0, 1fr);
  }
  .checkout-aside {
    position: static;
    order: 2;
  }
  .checkout-card,
  .checkout-channel {
    scroll-margin-top: 136px;
  }
  .checkout-steps {
    width: 100%;
    justify-content: space-between;
  }
  .checkout-steps li {
    flex: 1;
    justify-content: center;
    padding-right: 6px;
  }
}

@media (max-width: 720px) {
  .address-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .checkout-page {
    padding-top: 8px;
  }
  .checkout-head {
    margin-bottom: 16px;
  }
  .checkout-card {
    padding: 16px 14px 18px;
    border-radius: 24px;
  }
  .checkout-steps li {
    font-size: 12px;
    gap: 4px;
  }
  .checkout-steps li span {
    width: 22px;
    height: 22px;
    font-size: 11px;
  }
  .checkout-channel {
    padding: 11px 12px;
  }
  .agreement-box {
    padding: 12px;
  }
  .agreement-box__error,
  .agreement-box__hint {
    padding-left: 0;
  }
  .fulfil-options {
    grid-template-columns: minmax(0, 1fr);
  }
  .fulfil-option {
    padding: 11px 12px;
  }
}
</style>
