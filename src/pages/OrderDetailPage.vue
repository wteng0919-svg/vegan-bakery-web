<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { BRAND } from '@/config/brand'
import { CHANNELS, FULFILLMENTS } from '@/config/commerce'
import { SHOW_DEV_TOOLS } from '@/config/runtime'
import {
  canCancelOrder,
  canPayOrder,
  getFulfillmentLabel,
  getOrderDisplayStatus,
  getPaymentLabel,
  getProductionLabel,
  isReservationExpired,
} from '@/domain/orderStatus'
import { getErrorMessage, isServiceError, orderService } from '@/services'
import { useUiStore } from '@/stores/ui'
import type { Order } from '@/types'
import { formatDateTime } from '@/utils/date'
import { formatMoney, formatPriceDelta } from '@/utils/money'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppModal from '@/components/ui/AppModal.vue'
import AppSpinner from '@/components/ui/AppSpinner.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import NotFoundState from '@/components/ui/NotFoundState.vue'
import ProductImage from '@/components/ui/ProductImage.vue'
import type { IconName } from '@/components/ui/icons'

interface InfoRow {
  icon: IconName
  label: string
  value: string
}

interface StatusStep {
  key: 'payment' | 'production' | 'fulfillment'
  title: string
  icon: IconName
  statusLabel: string
  hint: string
  state: 'done' | 'active' | 'todo' | 'muted' | 'cancelled'
}

const route = useRoute()
const router = useRouter()
const ui = useUiStore()

const orderNo = computed(() => String(route.params.orderNo ?? ''))
const order = ref<Order | null>(null)
const loading = ref(true)
const error = ref('')
const notFound = ref(false)
const paying = ref(false)
const cancelling = ref(false)
const cancelDialogOpen = ref(false)
let requestSeq = 0

async function load(): Promise<void> {
  const seq = (requestSeq += 1)
  loading.value = true
  error.value = ''
  notFound.value = false
  try {
    const result = await orderService.get(orderNo.value)
    if (seq !== requestSeq) return
    order.value = result
    document.title = `${result.orderNo} | 我的订单 | ${BRAND.name}`
  } catch (err) {
    if (seq !== requestSeq) return
    if (isServiceError(err) && err.code === 'NOT_FOUND') {
      notFound.value = true
      order.value = null
      document.title = `没有找到这笔订单 | ${BRAND.name}`
    } else {
      error.value = getErrorMessage(err, '订单详情加载失败，请稍后再试')
    }
  } finally {
    if (seq === requestSeq) loading.value = false
  }
}

watch(
  orderNo,
  () => {
    cancelDialogOpen.value = false
    void load()
  },
  { immediate: true },
)

const display = computed(() => (order.value ? getOrderDisplayStatus(order.value) : null))
const canPay = computed(() => !!order.value && canPayOrder(order.value))
const showDemoPay = computed(() => SHOW_DEV_TOOLS && canPay.value)
const canCancel = computed(() => !!order.value && canCancelOrder(order.value))
const reservationExpired = computed(() => (order.value ? isReservationExpired(order.value) : false))
const reservationNote = computed(() => {
  const current = order.value
  if (!current || !current.reservationExpiresAt) return ''
  if (current.paymentStatus !== 'unpaid' || current.fulfillmentStatus === 'cancelled') return ''
  const expiresText = formatDateTime(current.reservationExpiresAt)
  if (reservationExpired.value) {
    return `预占已于 ${expiresText} 到期；超时未支付订单将自动取消并释放名额与库存，请刷新查看最新状态。`
  }
  return `服务端已为你预占所选时段与库存，请在 ${expiresText} 前完成支付；超时未支付将自动取消并释放预占。`
})
const channelLabel = computed(() => (order.value ? CHANNELS[order.value.channel].label : ''))
const totalQuantity = computed(() =>
  order.value ? order.value.items.reduce((sum, line) => sum + line.quantity, 0) : 0,
)
const contactLabel = computed(() => {
  if (!order.value) return '联系人'
  if (order.value.fulfillment === 'express') return '收件人'
  if (order.value.fulfillment === 'local_delivery') return '收货人'
  return '联系人'
})

const fulfilRows = computed<InfoRow[]>(() => {
  const current = order.value
  if (!current) return []
  const info = current.fulfillmentInfo
  const rows: InfoRow[] = [
    { icon: FULFILLMENTS[current.fulfillment].icon, label: '履约方式', value: info.label },
  ]
  if (current.fulfillment === 'pickup') {
    if (info.storeName) rows.push({ icon: 'store', label: '门店', value: info.storeName })
    if (info.storeAddress) rows.push({ icon: 'pin', label: '门店地址', value: info.storeAddress })
    if (info.dateLabel) {
      rows.push({
        icon: 'calendar',
        label: '预约时间',
        value: `${info.dateLabel} ${info.timeLabel ?? ''}`.trim(),
      })
    }
  } else if (current.fulfillment === 'local_delivery') {
    if (info.regionName) rows.push({ icon: 'pin', label: '配送片区', value: info.regionName })
    if (info.dateLabel) {
      rows.push({
        icon: 'calendar',
        label: '预约时间',
        value: `${info.dateLabel} ${info.timeLabel ?? ''}`.trim(),
      })
    }
    if (info.addressText) rows.push({ icon: 'pin', label: '配送地址', value: info.addressText })
  } else {
    if (info.dateLabel) {
      rows.push({
        icon: 'calendar',
        label: '预计发货日',
        value: `${info.dateLabel}（仅为预计发货日，不是到达日期）`,
      })
    }
    if (info.shipNote) rows.push({ icon: 'info', label: '寄送说明', value: info.shipNote })
    if (info.addressText) rows.push({ icon: 'pin', label: '收件地址', value: info.addressText })
    if (current.trackingCompany) {
      rows.push({ icon: 'truck', label: '物流公司', value: current.trackingCompany })
    }
    if (current.trackingNo) {
      rows.push({ icon: 'note', label: '快递单号', value: current.trackingNo })
    }
    if (current.shippedAt) {
      rows.push({ icon: 'clock', label: '发货时间', value: formatDateTime(current.shippedAt) })
    }
  }
  return rows
})

const contactRows = computed<InfoRow[]>(() => {
  const current = order.value
  if (!current) return []
  return [
    { icon: 'user', label: contactLabel.value, value: current.contact.name },
    { icon: 'phone', label: '手机号', value: current.contact.phone },
  ]
})

const steps = computed<StatusStep[]>(() => {
  const current = order.value
  if (!current) return []

  /* 支付 */
  let paymentHint = current.reservationExpiresAt
    ? `尚未支付；请在 ${formatDateTime(current.reservationExpiresAt)} 预占到期前完成支付`
    : '尚未支付'
  let paymentState: StatusStep['state'] = 'active'
  if (current.paymentStatus === 'paid') {
    paymentHint = current.paidAt
      ? `支付于 ${formatDateTime(current.paidAt)} 完成`
      : '支付已完成'
    paymentState = 'done'
  } else if (current.paymentStatus === 'refunding') {
    paymentHint = '支付款项在订单关闭后到账，退款处理中'
  } else if (current.paymentStatus === 'refunded') {
    paymentHint = '订单已关闭，支付款项已退回'
    paymentState = 'muted'
  } else if (current.fulfillmentStatus === 'cancelled') {
    paymentHint = current.cancelReason === 'expired' ? '订单超时未支付，已自动取消' : '订单已取消，无需支付'
    paymentState = 'muted'
  }

  /* 制作 */
  let productionHint = '待进入备货与制作排期'
  let productionState: StatusStep['state'] = 'todo'
  switch (current.productionStatus) {
    case 'pending':
      productionHint =
        current.paymentStatus === 'paid'
          ? '已支付，等待进入制作排期'
          : '支付完成后进入备货与制作排期'
      productionState = current.paymentStatus === 'paid' ? 'active' : 'todo'
      break
    case 'in_progress':
      productionHint = '烘焙师正在按预约时段备货制作'
      productionState = 'active'
      break
    case 'ready':
      productionHint = '已备好，等待后续履约'
      productionState = 'done'
      break
    case 'cancelled':
      productionHint = '订单已取消，不再制作'
      productionState = 'cancelled'
      break
    case 'not_applicable':
      productionHint = '该订单无需制作环节'
      productionState = 'muted'
      break
  }

  /* 履约 */
  const fulfilTitle =
    current.fulfillment === 'express'
      ? '履约 · 寄送'
      : current.fulfillment === 'pickup'
        ? '履约 · 自取'
        : '履约 · 配送'
  let fulfilmentHint = '等待后续履约安排'
  let fulfilmentState: StatusStep['state'] = 'todo'
  switch (current.fulfillmentStatus) {
    case 'unfulfilled':
      fulfilmentHint =
        current.fulfillment === 'express'
          ? '等待在预计发货日寄出（不承诺到达日）'
          : current.fulfillment === 'pickup'
            ? '等待按预约时段到店自取'
            : '等待按预约时段配送'
      fulfilmentState =
        current.paymentStatus === 'paid' && current.productionStatus === 'ready' ? 'active' : 'todo'
      break
    case 'ready_for_pickup':
      fulfilmentHint = '商品已备好，请在预约时段到店自取'
      fulfilmentState = 'active'
      break
    case 'out_for_delivery':
      fulfilmentHint = '西安同城配送进行中，请留意预约时段与联系人信息'
      fulfilmentState = 'active'
      break
    case 'shipped': {
      const tracking = [current.trackingCompany, current.trackingNo].filter(Boolean).join(' · ')
      fulfilmentHint = tracking
        ? `已交给快递：${tracking}`
        : '已交给快递 · 物流信息以实际记录为准'
      fulfilmentState = 'active'
      break
    }
    case 'completed':
      fulfilmentHint = '履约已完成'
      fulfilmentState = 'done'
      break
    case 'cancelled':
      fulfilmentHint = '订单已取消，未进入履约'
      fulfilmentState = 'cancelled'
      break
  }

  return [
    {
      key: 'payment',
      title: '支付',
      icon: 'card',
      statusLabel: getPaymentLabel(current.paymentStatus),
      hint: paymentHint,
      state: paymentState,
    },
    {
      key: 'production',
      title: '制作',
      icon: 'cupcake',
      statusLabel: getProductionLabel(current.productionStatus),
      hint: productionHint,
      state: productionState,
    },
    {
      key: 'fulfillment',
      title: fulfilTitle,
      icon: FULFILLMENTS[current.fulfillment].icon,
      statusLabel: getFulfillmentLabel(current.fulfillmentStatus),
      hint: fulfilmentHint,
      state: fulfilmentState,
    },
  ]
})

function goOrders(): void {
  void router.push('/orders')
}

async function handleDemoPay(): Promise<void> {
  const current = order.value
  if (!SHOW_DEV_TOOLS || !current || paying.value || cancelling.value || !canPay.value) return
  paying.value = true
  try {
    const updated = await orderService.demoPay(current.orderNo)
    order.value = updated
    ui.notify({
      message: '模拟支付成功，订单进入待制作排期',
      tone: 'success',
      duration: 3600,
    })
  } catch (err) {
    ui.notify({ message: getErrorMessage(err, '模拟支付失败，请稍后再试'), tone: 'error' })
    void load()
  } finally {
    paying.value = false
  }
}

function requestCancel(): void {
  if (!order.value || paying.value || cancelling.value) return
  cancelDialogOpen.value = true
}

function closeCancelDialog(): void {
  if (cancelling.value) return
  cancelDialogOpen.value = false
}

async function confirmCancel(): Promise<void> {
  const current = order.value
  if (!current || cancelling.value) return
  cancelling.value = true
  try {
    const updated = await orderService.cancel(current.orderNo)
    order.value = updated
    cancelDialogOpen.value = false
    ui.notify({ message: '订单已取消，预占名额与库存已释放', tone: 'success', duration: 3200 })
  } catch (err) {
    cancelDialogOpen.value = false
    ui.notify({ message: getErrorMessage(err, '取消订单失败，请稍后再试'), tone: 'error' })
    void load()
  } finally {
    cancelling.value = false
  }
}
</script>

<template>
  <div class="page-shell order-detail-page">
    <div class="container order-detail-container">
      <div class="order-topbar">
        <button type="button" class="btn btn--link btn--sm order-back" @click="goOrders">
          <AppIcon name="arrow-left" :size="15" />
          <span>返回我的订单</span>
        </button>
      </div>

      <!-- 加载骨架 -->
      <div v-if="loading" aria-hidden="true">
        <div class="skeleton od-skeleton od-skeleton--hero" />
        <div class="skeleton od-skeleton od-skeleton--steps" />
        <div class="od-skeleton-grid">
          <div class="skeleton od-skeleton od-skeleton--block" />
          <div class="skeleton od-skeleton od-skeleton--block" />
        </div>
      </div>
      <p v-if="loading" class="sr-only" role="status">正在加载订单详情…</p>

      <NotFoundState
        v-else-if="notFound"
        eyebrow="订单不见了"
        title="没有找到这笔订单"
        description="订单可能不存在、已失效，或不属于当前访客身份。你可以回到我的订单查看当前记录。"
        primary-to="/orders"
        primary-label="返回我的订单"
        secondary-to="/"
        secondary-label="回到首页"
      />

      <ErrorState
        v-else-if="error || !order || !display"
        title="订单详情没有加载出来"
        :message="error || '请稍后再试'"
        retry-label="重新加载订单"
        @retry="load"
      />

      <template v-else>
        <!-- 状态概览 -->
        <header class="order-hero panel" :class="`order-hero--${display.tone}`">
          <div class="order-hero__main">
            <div class="order-hero__tags">
              <span class="badge" :class="`badge--${display.tone}`">{{ display.label }}</span>
              <span class="badge badge--green">{{ channelLabel }}</span>
            </div>
            <p class="eyebrow order-hero__eyebrow">订单详情</p>
            <h1 class="order-hero__title" data-testid="order-status-label">{{ display.label }}</h1>
            <p class="order-hero__desc">{{ display.description }}</p>
            <div class="order-hero__meta">
              <span><AppIcon name="note" :size="15" /> 订单号 {{ order.orderNo }}</span>
              <span><AppIcon name="clock" :size="15" /> {{ formatDateTime(order.createdAt) }} 创建</span>
            </div>

            <div v-if="reservationNote" class="notice notice--warn order-hero__notice">
              <AppIcon name="info" :size="16" class="notice__icon" />
              <span>
                <strong>{{ reservationExpired ? '预占已到期。' : '订单已提交，尚未支付。' }}</strong>
                {{ reservationNote }}
              </span>
            </div>
            <div v-else-if="order.fulfillmentStatus === 'cancelled'" class="notice order-hero__notice">
              <AppIcon name="info" :size="16" class="notice__icon" />
              <span v-if="order.cancelReason === 'expired'">订单超时未支付，已自动取消并释放预占名额与库存。</span>
              <span v-else>订单已取消，预占名额与库存已释放，未进入履约。</span>
            </div>
          </div>

          <div class="order-hero__actions">
            <button
              v-if="showDemoPay"
              type="button"
              class="btn btn--wheat btn--lg order-hero__pay"
              :disabled="paying || cancelling"
              :aria-busy="paying"
              data-testid="demo-pay"
              @click="handleDemoPay"
            >
              <AppSpinner v-if="paying" :size="17" />
              <AppIcon v-else name="card" :size="18" />
              <span>{{ paying ? '模拟支付处理中…' : `模拟支付 ${formatMoney(order.amounts.totalCents)}` }}</span>
            </button>
            <p v-if="showDemoPay" class="order-hero__pay-note">
              <AppIcon name="lock" :size="14" />
              <span>开发环境模拟支付：调用后端模拟支付接口，不会发起真实支付或扣款。</span>
            </p>
            <button
              v-if="canCancel"
              type="button"
              class="btn btn--danger"
              :disabled="paying || cancelling"
              data-testid="cancel-order"
              @click="requestCancel"
            >
              <AppIcon name="close" :size="16" />
              <span>取消订单</span>
            </button>
            <RouterLink v-if="!showDemoPay && !canCancel" to="/" class="btn btn--wheat btn--lg">
              <AppIcon name="cupcake" :size="18" />
              <span>再挑一份烘焙</span>
            </RouterLink>
          </div>
        </header>

        <!-- 三个独立字段的合成进度 -->
        <section class="panel order-block order-progress" aria-labelledby="progress-title">
          <header class="block-head">
            <div>
              <h2 id="progress-title" class="block-title">状态进度</h2>
              <p class="block-sub">
                支付、制作、履约分别由服务端保存为独立字段，上方展示状态由这三个字段合成。
              </p>
            </div>
          </header>
          <ol class="steps">
            <li
              v-for="step in steps"
              :key="step.key"
              class="step"
              :class="`step--${step.state}`"
              :data-step="step.key"
              :data-state="step.state"
            >
              <span class="step__icon" aria-hidden="true"><AppIcon :name="step.icon" :size="20" /></span>
              <div class="step__body">
                <p class="step__kicker">{{ step.title }}</p>
                <strong class="step__label">{{ step.statusLabel }}</strong>
                <p class="step__hint">{{ step.hint }}</p>
              </div>
            </li>
          </ol>
        </section>

        <div class="order-layout">
          <div class="order-main">
            <!-- 商品与定制快照 -->
            <section class="panel order-block" aria-labelledby="items-title">
              <header class="block-head">
                <h2 id="items-title" class="block-title">商品与定制</h2>
                <span class="badge badge--surface">共 {{ totalQuantity }} 件</span>
              </header>
              <ul class="order-items">
                <li
                  v-for="(line, index) in order.items"
                  :key="`${line.skuId}-${index}`"
                  class="order-item"
                >
                  <RouterLink
                    :to="`/products/${line.productSlug}`"
                    class="order-item__thumb"
                    :aria-label="`查看「${line.productName}」商品页`"
                  >
                    <ProductImage
                      :image-url="line.imageUrl"
                      :image-key="line.imageKey"
                      :alt="`${line.productName} ${line.skuLabel}`"
                      width="120"
                      height="96"
                      loading="eager"
                      :data-testid="`order-line-image-${index}`"
                    />
                  </RouterLink>
                  <div class="order-item__main">
                    <div class="order-item__top">
                      <div class="order-item__heading">
                        <h3 class="order-item__name">{{ line.productName }}</h3>
                        <p class="order-item__spec">{{ line.skuLabel }}</p>
                      </div>
                      <div class="order-item__price">
                        <span>×{{ line.quantity }}</span>
                        <strong>{{ formatMoney(line.lineTotalCents) }}</strong>
                      </div>
                    </div>

                    <ul
                      v-if="line.customizations.length"
                      class="order-item__customs"
                      :aria-label="`${line.productName} 的定制快照`"
                    >
                      <li v-for="(custom, i) in line.customizations" :key="i">
                        <span class="order-item__custom-label">{{ custom.label }}</span>
                        <strong class="order-item__custom-value">
                          {{ custom.displayValue }}
                          <template v-if="custom.priceDeltaCents > 0">
                            （{{ formatPriceDelta(custom.priceDeltaCents) }}）
                          </template>
                        </strong>
                      </li>
                    </ul>
                    <p v-else class="order-item__no-custom">默认配置，无额外定制</p>

                    <p class="order-item__unit">
                      单价 {{ formatMoney(line.unitPriceCents) }}（基础价
                      {{ formatMoney(line.basePriceCents) }}
                      <template v-if="line.unitPriceCents > line.basePriceCents">
                        + 定制 {{ formatMoney(line.unitPriceCents - line.basePriceCents) }}
                      </template>
                      ）
                    </p>
                  </div>
                </li>
              </ul>
            </section>

            <!-- 履约信息与联系人 -->
            <section class="panel order-block" aria-labelledby="fulfil-title">
              <header class="block-head">
                <h2 id="fulfil-title" class="block-title">
                  {{ order.fulfillment === 'express' ? '发货信息' : '预约与履约信息' }}
                </h2>
                <span class="badge badge--wheat-soft">{{ FULFILLMENTS[order.fulfillment].label }}</span>
              </header>
              <div class="info-dl">
                <div v-for="row in fulfilRows" :key="row.label" class="info-row">
                  <AppIcon :name="row.icon" :size="17" class="info-row__icon" />
                  <div class="info-row__body">
                    <p class="info-row__label">{{ row.label }}</p>
                    <p class="info-row__value">{{ row.value }}</p>
                  </div>
                </div>
              </div>

              <h3 class="info-subtitle">联系人信息</h3>
              <div class="info-dl info-dl--two">
                <div v-for="row in contactRows" :key="row.label" class="info-row">
                  <AppIcon :name="row.icon" :size="17" class="info-row__icon" />
                  <div class="info-row__body">
                    <p class="info-row__label">{{ row.label }}</p>
                    <p class="info-row__value">{{ row.value }}</p>
                  </div>
                </div>
              </div>
            </section>
          </div>

          <aside class="order-aside" aria-label="金额与取消说明">
            <section class="panel order-block" aria-labelledby="amount-title">
              <header class="block-head">
                <h2 id="amount-title" class="block-title">金额明细</h2>
                <span class="badge badge--surface">订单金额</span>
              </header>
              <dl class="amount-list">
                <div>
                  <dt>商品小计（{{ totalQuantity }} 件）</dt>
                  <dd>{{ formatMoney(order.amounts.itemsSubtotalCents) }}</dd>
                </div>
                <div v-if="order.amounts.customizationTotalCents > 0">
                  <dt>其中：定制价差</dt>
                  <dd>{{ formatMoney(order.amounts.customizationTotalCents) }}</dd>
                </div>
                <div>
                  <dt>
                    配送费
                    <small>{{ order.amounts.shippingLabel }}</small>
                  </dt>
                  <dd>
                    {{
                      order.amounts.shippingFeeCents === 0
                        ? '免配送费'
                        : formatMoney(order.amounts.shippingFeeCents)
                    }}
                  </dd>
                </div>
                <div v-if="order.amounts.discountCents > 0" class="is-discount">
                  <dt>
                    满减优惠
                    <small>{{ order.amounts.discountLabel }}</small>
                  </dt>
                  <dd>-{{ formatMoney(order.amounts.discountCents) }}</dd>
                </div>
              </dl>
              <div class="amount-total">
                <span>应付总额</span>
                <strong data-testid="order-total">{{ formatMoney(order.amounts.totalCents) }}</strong>
              </div>
              <p class="amount-note">
                <AppIcon name="info" :size="14" />
                <span>金额为服务端订单快照；定制价差已包含在商品小计与每件单价中，不重复计算。</span>
              </p>
            </section>

            <section class="panel order-block" aria-labelledby="policy-title">
              <header class="block-head">
                <h2 id="policy-title" class="block-title">取消与退款说明</h2>
              </header>
              <p class="policy-text">{{ order.cancelPolicy }}</p>
              <div class="order-times">
                <p>最后更新：{{ formatDateTime(order.updatedAt) }}</p>
                <p v-if="order.reservationExpiresAt && order.paymentStatus === 'unpaid'">预占到期时间：{{ formatDateTime(order.reservationExpiresAt) }}</p>
                <p v-if="order.paidAt">支付时间：{{ formatDateTime(order.paidAt) }}</p>
                <p v-if="order.cancelledAt">取消时间：{{ formatDateTime(order.cancelledAt) }}</p>
                <p v-if="order.cancelReason === 'expired'">取消原因：超时未支付，系统自动取消</p>
                <p v-else-if="order.cancelReason === 'customer'">取消原因：顾客主动取消</p>
                <p v-if="order.shippedAt">发货时间：{{ formatDateTime(order.shippedAt) }}</p>
                <p v-if="order.completedAt">完成时间：{{ formatDateTime(order.completedAt) }}</p>
              </div>
            </section>
          </aside>
        </div>

        <div class="order-foot">
          <button type="button" class="btn btn--ghost" @click="goOrders">
            <AppIcon name="arrow-left" :size="16" />
            <span>返回我的订单</span>
          </button>
          <p><AppIcon name="info" :size="14" /><span>订单与状态由服务端保存 · 仅当前访客身份可查看</span></p>
        </div>
      </template>
    </div>

    <AppModal
      :open="cancelDialogOpen"
      title="取消这笔订单？"
      :description="`订单 ${orderNo} 尚未支付。取消后订单不可恢复，已预占的时段与库存将立即释放，不会产生任何扣款。`"
      confirm-label="确认取消订单"
      cancel-label="保留订单"
      loading-label="正在取消…"
      tone="danger"
      icon="alert"
      :loading="cancelling"
      @confirm="confirmCancel"
      @cancel="closeCancelDialog"
    />
  </div>
</template>

<style scoped>
.order-detail-page {
  padding-top: 14px;
}
.order-detail-container {
  max-width: 1080px;
}
.order-topbar {
  margin-bottom: 8px;
}
.order-back {
  gap: 4px;
  text-decoration: none;
  color: var(--color-cocoa);
}
.order-hero {
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px 28px;
  flex-wrap: wrap;
  padding: 24px 26px;
  border-radius: 32px;
  background:
    radial-gradient(circle at 96% 0%, rgba(242, 200, 148, 0.45), transparent 38%),
    var(--color-surface);
  border-left: 7px solid var(--color-wheat);
}
.order-hero--accent {
  border-left-color: var(--color-cocoa);
}
.order-hero--info {
  border-left-color: var(--color-green);
}
.order-hero--success {
  border-left-color: var(--color-green-deep);
}
.order-hero--muted {
  border-left-color: #b8a796;
}
.order-hero__main {
  flex: 1 1 420px;
  min-width: 0;
}
.order-hero__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
.order-hero__eyebrow {
  margin-top: 12px;
  color: var(--color-text-soft);
  letter-spacing: 0.12em;
  font-size: 11.5px;
}
.order-hero__title {
  margin-top: 4px;
  font-family: var(--font-display);
  font-size: clamp(28px, 4vw, 38px);
  font-weight: 800;
  line-height: 1.25;
  color: var(--color-cocoa-ink);
  overflow-wrap: anywhere;
}
.order-hero__desc {
  margin-top: 8px;
  max-width: 52ch;
  font-size: 14.5px;
  line-height: 1.75;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}
.order-hero__meta {
  margin-top: 12px;
  display: flex;
  flex-wrap: wrap;
  gap: 5px 16px;
  font-size: 12.5px;
  color: var(--color-text-soft);
}
.order-hero__meta span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  overflow-wrap: anywhere;
}
.order-hero__meta .app-icon {
  color: var(--color-cocoa);
  flex: none;
}
.order-hero__notice {
  margin-top: 14px;
  max-width: 640px;
}
.order-hero__actions {
  flex: none;
  max-width: 290px;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 8px;
}
.order-hero__pay {
  min-height: 52px;
  padding: 0 20px;
  font-size: 15.5px;
}
.order-hero__pay-note {
  display: flex;
  align-items: flex-start;
  gap: 5px;
  font-size: 12px;
  line-height: 1.55;
  color: var(--color-text-soft);
}
.order-hero__pay-note .app-icon {
  flex: none;
  margin-top: 2px;
  color: var(--color-cocoa);
}
.order-hero__actions .btn--danger {
  min-height: 44px;
}

.order-block {
  padding: 20px 20px 18px;
  border-radius: 26px;
  min-width: 0;
}
.order-progress {
  margin-top: 14px;
}
.block-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px 12px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}
.block-title {
  font-family: var(--font-display);
  font-size: 19px;
  font-weight: 800;
  line-height: 1.4;
  color: var(--color-cocoa-ink);
}
.block-sub {
  margin-top: 3px;
  max-width: 66ch;
  font-size: 12.5px;
  line-height: 1.65;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}
.steps {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}
.step {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 13px;
  border-radius: 18px;
  border: 1.5px solid var(--color-line);
  background: var(--color-logo-bg);
  min-width: 0;
}
.step__icon {
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  flex: none;
  border-radius: 50%;
  background: var(--color-surface);
  border: 1px solid var(--color-line);
  color: var(--color-cocoa);
}
.step__body {
  min-width: 0;
}
.step__kicker {
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.08em;
  color: var(--color-text-soft);
  line-height: 1.4;
}
.step__label {
  display: block;
  margin-top: 1px;
  font-family: var(--font-display);
  font-size: 16px;
  font-weight: 800;
  line-height: 1.4;
  color: var(--color-cocoa-ink);
  overflow-wrap: anywhere;
}
.step__hint {
  margin-top: 3px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}
.step--active {
  border-color: var(--color-cocoa);
  background: var(--color-wheat-wash);
  box-shadow: inset 0 0 0 1px var(--color-cocoa);
}
.step--active .step__icon {
  background: var(--color-wheat-pale);
  color: var(--color-cocoa-700);
}
.step--done {
  border-color: var(--color-success-line);
  background: var(--color-success-bg);
}
.step--done .step__icon {
  background: var(--color-surface);
  border-color: var(--color-success-line);
  color: var(--color-green-deep);
}
.step--cancelled,
.step--muted {
  background: #f3ede6;
  border-color: #e2d5c7;
  border-style: dashed;
}
.step--cancelled .step__icon,
.step--muted .step__icon {
  color: #8a7764;
  background: #faf5ee;
}
.step--cancelled .step__label,
.step--muted .step__label {
  color: #6a5746;
}

.order-layout {
  margin-top: 14px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 336px;
  gap: 14px;
  align-items: start;
}
.order-main {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}
.order-aside {
  position: sticky;
  top: 96px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}
.order-items {
  display: flex;
  flex-direction: column;
}
.order-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px 0;
  border-bottom: 1px dashed var(--color-line);
}
.order-item:first-child {
  padding-top: 2px;
}
.order-item:last-child {
  border-bottom: 0;
  padding-bottom: 0;
}
.order-item__thumb {
  flex: none;
  width: 88px;
  border-radius: 16px;
  overflow: hidden;
  border: 1px solid var(--color-line);
  background: var(--color-logo-bg);
}
.order-item__thumb img {
  width: 100%;
  height: auto;
  aspect-ratio: 5 / 4;
  object-fit: cover;
}
.order-item__main {
  flex: 1;
  min-width: 0;
}
.order-item__top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
.order-item__heading {
  min-width: 0;
  flex: 1 1 150px;
}
.order-item__name {
  font-family: var(--font-display);
  font-size: 17px;
  font-weight: 800;
  line-height: 1.4;
  color: var(--color-cocoa-ink);
  overflow-wrap: anywhere;
}
.order-item__spec {
  margin-top: 2px;
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}
.order-item__price {
  flex: none;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  line-height: 1.3;
}
.order-item__price span {
  font-family: var(--font-latin);
  font-size: 12px;
  font-weight: 700;
  color: var(--color-text-soft);
}
.order-item__price strong {
  font-family: var(--font-latin);
  font-size: 16px;
  font-weight: 800;
  color: var(--color-cocoa-700);
  font-variant-numeric: tabular-nums;
}
.order-item__customs {
  margin-top: 8px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 8px 10px;
  border-radius: 13px;
  background: var(--color-logo-bg);
  border: 1px solid var(--color-line);
}
.order-item__customs li {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  flex-wrap: wrap;
  font-size: 12.5px;
  line-height: 1.6;
}
.order-item__custom-label {
  flex: none;
  font-weight: 700;
  color: var(--color-green-deep);
}
.order-item__custom-value {
  font-weight: 700;
  color: var(--color-cocoa-700);
  overflow-wrap: anywhere;
  word-break: break-word;
  min-width: 0;
  flex: 1;
}
.order-item__no-custom {
  margin-top: 7px;
  font-size: 12.5px;
  color: var(--color-text-soft);
}
.order-item__unit {
  margin-top: 6px;
  font-size: 12px;
  line-height: 1.55;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}

.info-dl {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.info-dl--two {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.info-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 9px 11px;
  border-radius: 14px;
  background: var(--color-logo-bg);
  border: 1px solid var(--color-line);
  min-width: 0;
}
.info-row__icon {
  flex: none;
  margin-top: 2px;
  color: var(--color-cocoa);
}
.info-row__body {
  min-width: 0;
}
.info-row__label {
  font-size: 11.5px;
  font-weight: 800;
  letter-spacing: 0.05em;
  color: var(--color-green-deep);
  line-height: 1.4;
}
.info-row__value {
  margin-top: 2px;
  font-size: 13.5px;
  line-height: 1.65;
  color: var(--color-cocoa-700);
  overflow-wrap: anywhere;
}
.info-subtitle {
  margin: 16px 0 8px;
  font-family: var(--font-display);
  font-size: 14.5px;
  font-weight: 800;
  color: var(--color-cocoa-ink);
}

.amount-list {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 9px;
}
.amount-list > div {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}
.amount-list dt {
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.5;
  color: var(--color-text-soft);
  min-width: 0;
}
.amount-list dt small {
  display: block;
  font-size: 11.5px;
  line-height: 1.45;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}
.amount-list dd {
  margin: 0;
  flex: none;
  font-family: var(--font-latin);
  font-size: 14px;
  font-weight: 800;
  line-height: 1.5;
  color: var(--color-cocoa-700);
  font-variant-numeric: tabular-nums;
}
.amount-list .is-discount dd {
  color: var(--color-green-deep);
}
.amount-total {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1.5px dashed var(--color-line-strong);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.amount-total span {
  font-size: 14px;
  font-weight: 800;
  color: var(--color-cocoa-ink);
}
.amount-total strong {
  font-family: var(--font-latin);
  font-size: 29px;
  font-weight: 800;
  line-height: 1.15;
  color: var(--color-cocoa-700);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.amount-note {
  margin-top: 10px;
  display: flex;
  align-items: flex-start;
  gap: 5px;
  font-size: 11.5px;
  line-height: 1.6;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}
.amount-note .app-icon {
  flex: none;
  margin-top: 2px;
  color: var(--color-cocoa);
}
.policy-text {
  font-size: 13px;
  line-height: 1.85;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}
.order-times {
  margin-top: 10px;
  padding-top: 9px;
  border-top: 1px dashed var(--color-line);
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: 11.5px;
  line-height: 1.6;
  color: var(--color-text-soft);
}
.order-foot {
  margin-top: 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px 18px;
  flex-wrap: wrap;
}
.order-foot p {
  display: inline-flex;
  align-items: flex-start;
  gap: 5px;
  font-size: 12px;
  line-height: 1.55;
  color: var(--color-text-soft);
}
.order-foot p .app-icon {
  flex: none;
  margin-top: 2px;
  color: var(--color-cocoa);
}

/* skeleton */
.od-skeleton {
  border-radius: 28px;
}
.od-skeleton--hero {
  height: 236px;
  border-radius: 32px;
}
.od-skeleton--steps {
  margin-top: 14px;
  height: 140px;
  border-radius: 26px;
}
.od-skeleton-grid {
  margin-top: 14px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 336px;
  gap: 14px;
}
.od-skeleton--block {
  height: 360px;
  border-radius: 26px;
}

@media (max-width: 960px) {
  .order-layout,
  .od-skeleton-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .order-aside {
    position: static;
  }
  .order-hero__actions {
    width: 100%;
    max-width: none;
  }
}
@media (max-width: 760px) {
  .steps {
    grid-template-columns: minmax(0, 1fr);
  }
  .info-dl--two {
    grid-template-columns: minmax(0, 1fr);
  }
  .order-hero {
    padding: 18px 16px;
    border-radius: 26px;
  }
  .order-block {
    padding: 16px 14px;
    border-radius: 22px;
  }
  .order-item__thumb {
    width: 72px;
    border-radius: 14px;
  }
  .order-item {
    gap: 10px;
  }
  .od-skeleton--hero {
    height: 300px;
  }
}
</style>
