<script setup lang="ts">
import { computed } from 'vue'
import type { Quote, QuoteIssue } from '@/types'
import { formatDiscount, formatMoney } from '@/utils/money'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppSpinner from '@/components/ui/AppSpinner.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import ProductImage from '@/components/ui/ProductImage.vue'

const props = withDefaults(
  defineProps<{
    quote: Quote | null
    loading: boolean
    error?: string | null
    submitting: boolean
    disabled?: boolean
    submitLabel?: string
    disabledReason?: string
    channelLabel?: string
    fulfillmentLabel?: string
    reservationMinutes?: number | null
  }>(),
  {
    error: null,
    disabled: false,
    submitLabel: '提交订单',
    disabledReason: '',
    channelLabel: '',
    fulfillmentLabel: '',
    reservationMinutes: null,
  },
)

const emit = defineEmits<{
  submit: []
  'retry-quote': []
}>()

const FIELD_HANDLED_CODES: QuoteIssue['code'][] = [
  'SLOT_REQUIRED',
  'SLOT_INVALID',
  'SLOT_UNAVAILABLE',
  'REGION_REQUIRED',
  'REGION_INVALID',
]

const visibleIssues = computed(() =>
  (props.quote?.issues ?? []).filter((issue) => !FIELD_HANDLED_CODES.includes(issue.code)),
)

const promoPercent = computed(() => {
  const quote = props.quote
  if (!quote || !quote.promotionProgress.thresholdCents) return 0
  return Math.min(100, Math.round((quote.itemsSubtotalCents / quote.promotionProgress.thresholdCents) * 100))
})

const showSkeleton = computed(() => props.loading && !props.quote)
</script>

<template>
  <aside class="summary panel" aria-labelledby="summary-title" :aria-busy="loading">
    <header class="summary__head">
      <div>
        <p class="eyebrow eyebrow--plain summary__eyebrow">确认下单</p>
        <h2 id="summary-title" class="summary__title">订单摘要</h2>
      </div>
      <div class="summary__tags">
        <span v-if="channelLabel" class="badge badge--green">{{ channelLabel }}</span>
        <span v-if="fulfillmentLabel" class="badge badge--wheat-soft">{{ fulfillmentLabel }}</span>
      </div>
    </header>

    <div v-if="showSkeleton" class="summary__skeleton" aria-hidden="true">
      <div v-for="n in 2" :key="n" class="summary__skeleton-item">
        <div class="skeleton summary__skeleton-thumb" />
        <div class="summary__skeleton-lines">
          <div class="skeleton summary__skeleton-line" />
          <div class="skeleton summary__skeleton-line summary__skeleton-line--sm" />
        </div>
      </div>
      <div class="skeleton summary__skeleton-row" />
      <div class="skeleton summary__skeleton-row" />
      <div class="skeleton summary__skeleton-total" />
    </div>
    <p v-if="showSkeleton" class="sr-only" role="status">正在计算订单金额…</p>

    <ErrorState
      v-else-if="error"
      compact
      title="金额计算失败"
      :message="error"
      retry-label="重新计算"
      @retry="emit('retry-quote')"
    />

    <div v-else-if="!quote && disabledReason" class="summary-unavailable" role="status">
      <AppIcon name="info" :size="16" />
      <p>{{ disabledReason }}</p>
    </div>

    <template v-else-if="quote">
      <p v-if="loading" class="summary__refreshing" role="status">
        <AppSpinner :size="14" label="正在更新金额…" />
      </p>

      <ul class="summary-items" aria-label="商品明细">
        <li
          v-for="(line, index) in quote.lines"
          :key="`${line.skuId}-${index}`"
          class="summary-item"
        >
          <ProductImage
            class="summary-item__img"
            :image-url="line.imageUrl"
            :image-key="line.imageKey"
            :alt="`${line.productName} ${line.skuLabel}`"
            width="64"
            height="52"
            loading="lazy"
            :data-testid="`summary-line-image-${index}`"
          />
          <div class="summary-item__main">
            <div class="summary-item__row">
              <strong class="summary-item__name">{{ line.productName }}</strong>
              <span class="summary-item__qty">×{{ line.quantity }}</span>
            </div>
            <p class="summary-item__spec">
              {{ line.skuLabel }} · 单价 {{ formatMoney(line.unitPriceCents) }}
            </p>
            <ul v-if="line.customSummary.length" class="summary-item__customs">
              <li v-for="(custom, i) in line.customSummary" :key="i">{{ custom }}</li>
            </ul>
            <p v-else class="summary-item__customs-empty">默认配置，无额外定制</p>
          </div>
          <span class="summary-item__total">{{ formatMoney(line.lineTotalCents) }}</span>
        </li>
      </ul>

      <div class="summary-promo" :class="{ 'is-unlocked': quote.promotionProgress.unlocked }">
        <div class="summary-promo__row">
          <span class="summary-promo__text">
            <AppIcon name="sparkles" :size="15" />
            <span v-if="quote.promotionProgress.unlocked">
              已享「{{ quote.promotionProgress.label }}」
            </span>
            <span v-else>
              再选 {{ formatMoney(quote.promotionProgress.remainingCents) }} 可享「{{
                quote.promotionProgress.label
              }}」
            </span>
          </span>
          <strong v-if="quote.promotionProgress.unlocked">-{{ formatMoney(quote.discountCents) }}</strong>
        </div>
        <div class="summary-promo__bar" aria-hidden="true">
          <span :style="{ width: `${promoPercent}%` }" />
        </div>
      </div>

      <div v-if="visibleIssues.length" class="summary-issues" role="alert">
        <p v-for="(issue, index) in visibleIssues" :key="index">
          <AppIcon name="circle-alert" :size="15" />
          <span>{{ issue.message }}</span>
        </p>
      </div>

      <dl class="summary-amounts">
        <div>
          <dt>商品小计（{{ quote.itemCount }} 件）</dt>
          <dd>{{ formatMoney(quote.itemsSubtotalCents) }}</dd>
        </div>
        <div>
          <dt>
            配送费
            <small>{{ quote.shippingLabel }}</small>
          </dt>
          <dd>{{ quote.shippingFeeCents === 0 ? '免配送费' : formatMoney(quote.shippingFeeCents) }}</dd>
        </div>
        <div v-if="quote.discountCents > 0" class="is-discount">
          <dt>
            满减优惠
            <small>{{ quote.discountLabel }}</small>
          </dt>
          <dd>{{ formatDiscount(quote.discountCents) }}</dd>
        </div>
      </dl>

      <div class="summary-total">
        <span class="summary-total__label">
          应付总额
          <small>服务端实时计算，已含定制价差与配送费</small>
        </span>
        <strong class="summary-total__value" data-testid="summary-total">
          {{ formatMoney(quote.totalCents) }}
        </strong>
      </div>

      <div class="summary-submit">
        <button
          type="button"
          class="btn btn--wheat btn--lg btn--block summary-submit__btn"
          :disabled="disabled || submitting"
          :aria-busy="submitting"
          data-testid="submit-order"
          @click="emit('submit')"
        >
          <AppSpinner v-if="submitting" :size="17" />
          <AppIcon v-else name="shield" :size="18" />
          <span>{{ submitting ? '正在提交订单…' : submitLabel }}</span>
        </button>
        <p v-if="disabledReason && !submitting" class="summary-submit__reason" role="status">
          <AppIcon name="info" :size="14" />
          <span>{{ disabledReason }}</span>
        </p>
        <p class="summary-submit__note">
          <AppIcon name="lock" :size="14" />
          <span>
            提交订单后服务端将预占所选时段与库存{{
              reservationMinutes ? `（预占 ${reservationMinutes} 分钟，以订单预占到期时间为准）` : ''
            }}；超时未支付将自动取消并释放预占。
          </span>
        </p>
      </div>
    </template>
  </aside>
</template>

<style scoped>
.summary {
  padding: 22px 20px 20px;
  border-radius: 30px;
  background: var(--color-surface);
}
.summary__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}
.summary__eyebrow {
  font-size: 11.5px;
  color: var(--color-text-soft);
  letter-spacing: 0.12em;
}
.summary__title {
  margin-top: 3px;
  font-family: var(--font-display);
  font-size: 22px;
  font-weight: 800;
  line-height: 1.35;
  color: var(--color-cocoa-ink);
}
.summary__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  justify-content: flex-end;
}
.summary__refreshing {
  margin-top: 10px;
  display: flex;
  justify-content: flex-end;
  font-size: 12px;
  color: var(--color-text-soft);
}
.summary-items {
  margin-top: 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-top: 14px;
  border-top: 1px dashed var(--color-line);
}
.summary-item {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  min-width: 0;
}
.summary-item__img {
  flex: none;
  width: 56px;
  height: auto;
  aspect-ratio: 5 / 4;
  object-fit: cover;
  border-radius: 12px;
  border: 1px solid var(--color-line);
  background: var(--color-logo-bg);
}
.summary-item__main {
  flex: 1;
  min-width: 0;
}
.summary-item__row {
  display: flex;
  align-items: baseline;
  gap: 6px;
  flex-wrap: wrap;
}
.summary-item__name {
  font-family: var(--font-display);
  font-size: 14.5px;
  font-weight: 800;
  line-height: 1.4;
  color: var(--color-cocoa-ink);
  overflow-wrap: anywhere;
}
.summary-item__qty {
  font-family: var(--font-latin);
  font-size: 12px;
  font-weight: 800;
  color: var(--color-cocoa);
  white-space: nowrap;
}
.summary-item__spec {
  margin-top: 1px;
  font-size: 12px;
  line-height: 1.5;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}
.summary-item__customs {
  margin-top: 5px;
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 6px 8px;
  border-radius: 10px;
  background: var(--color-logo-bg);
  border: 1px solid var(--color-line);
  font-size: 11.5px;
  line-height: 1.5;
  color: var(--color-text-soft);
}
.summary-item__customs li {
  position: relative;
  padding-left: 9px;
  overflow-wrap: anywhere;
}
.summary-item__customs li::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0.68em;
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: var(--color-wheat-strong);
}
.summary-item__customs-empty {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--color-text-soft);
}
.summary-item__total {
  flex: none;
  font-family: var(--font-latin);
  font-size: 14px;
  font-weight: 800;
  color: var(--color-cocoa-700);
  font-variant-numeric: tabular-nums;
  padding-top: 1px;
}
.summary-promo {
  margin-top: 14px;
  padding: 10px 11px;
  border-radius: 14px;
  background: var(--color-logo-bg);
  border: 1px solid var(--color-line);
}
.summary-unavailable {
  margin-top: 16px;
  display: flex;
  align-items: flex-start;
  gap: 6px;
  padding: 11px 12px;
  border-radius: 14px;
  background: var(--color-warn-bg);
  border: 1px solid var(--color-line);
  font-size: 13px;
  font-weight: 700;
  line-height: 1.6;
  color: var(--color-warn);
  overflow-wrap: anywhere;
}
.summary-unavailable .app-icon {
  flex: none;
  margin-top: 2px;
}
.summary-promo.is-unlocked {
  background: var(--color-success-bg);
  border-color: var(--color-success-line);
}
.summary-promo__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12.5px;
  font-weight: 700;
  line-height: 1.5;
  color: var(--color-cocoa-700);
}
.summary-promo.is-unlocked .summary-promo__row {
  color: var(--color-green-ink);
}
.summary-promo__text {
  display: inline-flex;
  align-items: flex-start;
  gap: 5px;
  min-width: 0;
  overflow-wrap: anywhere;
}
.summary-promo__text .app-icon {
  flex: none;
  margin-top: 2px;
  color: var(--color-wheat-strong);
}
.summary-promo__row strong {
  flex: none;
  font-family: var(--font-latin);
  font-weight: 800;
  color: var(--color-green-deep);
}
.summary-promo__bar {
  margin-top: 7px;
  height: 5px;
  border-radius: 99px;
  background: rgba(135, 82, 45, 0.14);
  overflow: hidden;
}
.summary-promo__bar span {
  display: block;
  height: 100%;
  border-radius: 99px;
  background: linear-gradient(90deg, var(--color-wheat-strong), var(--color-wheat));
  transition: width 0.35s var(--ease-out);
}
.summary-promo.is-unlocked .summary-promo__bar span {
  background: linear-gradient(90deg, var(--color-green-deep), var(--color-green));
}
.summary-issues {
  margin-top: 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px 11px;
  border-radius: 13px;
  background: #fff4ee;
  border: 1px solid var(--color-danger-line);
}
.summary-issues p {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  font-size: 12.5px;
  font-weight: 700;
  line-height: 1.55;
  color: var(--color-danger-deep);
  overflow-wrap: anywhere;
}
.summary-issues .app-icon {
  flex: none;
  margin-top: 2px;
}
.summary-amounts {
  margin: 14px 0 0;
  padding-top: 13px;
  border-top: 1px dashed var(--color-line);
  display: flex;
  flex-direction: column;
  gap: 9px;
}
.summary-amounts > div {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}
.summary-amounts dt {
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.5;
  color: var(--color-text-soft);
  min-width: 0;
}
.summary-amounts dt small {
  display: block;
  font-size: 11.5px;
  color: var(--color-text-soft);
  opacity: 0.9;
  line-height: 1.45;
  overflow-wrap: anywhere;
}
.summary-amounts dd {
  margin: 0;
  flex: none;
  font-family: var(--font-latin);
  font-size: 14px;
  font-weight: 800;
  line-height: 1.5;
  color: var(--color-cocoa-700);
  font-variant-numeric: tabular-nums;
}
.summary-amounts .is-discount dd {
  color: var(--color-green-deep);
}
.summary-total {
  margin-top: 13px;
  padding-top: 13px;
  border-top: 1.5px dashed var(--color-line-strong);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.summary-total__label {
  font-size: 14px;
  font-weight: 800;
  color: var(--color-cocoa-ink);
  line-height: 1.4;
}
.summary-total__label small {
  display: block;
  margin-top: 2px;
  font-size: 11.5px;
  font-weight: 500;
  color: var(--color-text-soft);
}
.summary-total__value {
  font-family: var(--font-latin);
  font-size: 31px;
  font-weight: 800;
  line-height: 1.1;
  color: var(--color-cocoa-700);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.summary-submit {
  margin-top: 14px;
}
.summary-submit__btn {
  min-height: 52px;
  font-size: 16px;
}
.summary-submit__reason {
  margin-top: 9px;
  display: flex;
  align-items: flex-start;
  gap: 5px;
  font-size: 12.5px;
  font-weight: 700;
  line-height: 1.55;
  color: var(--color-warn);
  overflow-wrap: anywhere;
}
.summary-submit__reason .app-icon {
  flex: none;
  margin-top: 2px;
}
.summary-submit__note {
  margin-top: 9px;
  display: flex;
  align-items: flex-start;
  gap: 5px;
  font-size: 11.5px;
  line-height: 1.6;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}
.summary-submit__note .app-icon {
  flex: none;
  margin-top: 2px;
  color: var(--color-cocoa);
}

/* skeleton */
.summary__skeleton {
  margin-top: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.summary__skeleton-item {
  display: flex;
  gap: 10px;
}
.summary__skeleton-thumb {
  width: 56px;
  height: 46px;
  border-radius: 12px;
  flex: none;
}
.summary__skeleton-lines {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.summary__skeleton-line {
  height: 14px;
  width: 80%;
}
.summary__skeleton-line--sm {
  width: 52%;
}
.summary__skeleton-row {
  height: 18px;
  width: 100%;
}
.summary__skeleton-total {
  height: 54px;
  width: 100%;
  border-radius: 20px;
}
</style>
