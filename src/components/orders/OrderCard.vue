<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { BRAND } from '@/config/brand'
import { CHANNELS, FULFILLMENTS } from '@/config/commerce'
import { getOrderDisplayStatus } from '@/domain/orderStatus'
import type { Order } from '@/types'
import { formatDateTime } from '@/utils/date'
import { getProductImage } from '@/utils/assets'
import { formatMoney } from '@/utils/money'
import AppIcon from '@/components/ui/AppIcon.vue'

const props = defineProps<{ order: Order }>()

const display = computed(() => getOrderDisplayStatus(props.order))
const channelLabel = computed(() => CHANNELS[props.order.channel].label)
const fulfillmentLabel = computed(() => FULFILLMENTS[props.order.fulfillment].label)
const totalQuantity = computed(() => props.order.items.reduce((sum, item) => sum + item.quantity, 0))

const itemSummary = computed(() => {
  const names = props.order.items.map((line) => `${line.productName} ×${line.quantity}`)
  if (names.length <= 2) return names.join('、')
  return `${names.slice(0, 2).join('、')} 等 ${props.order.items.length} 种`
})

const appointmentText = computed(() => {
  const info = props.order.fulfillmentInfo
  if (props.order.fulfillment === 'express') {
    return `预计发货 ${info.dateLabel ?? '—'}（非到达日）`
  }
  const time = info.timeLabel ? ` ${info.timeLabel}` : ''
  return `${info.dateLabel ?? '—'}${time}`
})

const fulfilmentIcon = computed(() =>
  props.order.channel === 'express' ? 'truck' : FULFILLMENTS[props.order.fulfillment].icon,
)
</script>

<template>
  <article
    class="order-card panel"
    :class="`order-card--${display.tone}`"
    :data-testid="`order-card-${order.orderNo}`"
    :data-status="display.code"
  >
    <header class="order-card__head">
      <div class="order-card__id">
        <p class="order-card__no">订单号 {{ order.orderNo }}</p>
        <p class="order-card__time">{{ formatDateTime(order.createdAt) }} 创建</p>
      </div>
      <div class="order-card__badges">
        <span v-if="order.seed" class="badge badge--surface">演示预置</span>
        <span class="badge" :class="`badge--${display.tone}`">{{ display.label }}</span>
      </div>
    </header>

    <div class="order-card__body">
      <ul class="order-card__thumbs" aria-hidden="true">
        <li v-for="(line, index) in order.items.slice(0, 3)" :key="`${line.skuId}-${index}`">
          <img
            :src="getProductImage(line.imageKey)"
            :alt="`${BRAND.name} ${line.productName} 商品插画（演示占位）`"
            width="64"
            height="52"
            loading="lazy"
          />
        </li>
      </ul>

      <div class="order-card__main">
        <p class="order-card__names">{{ itemSummary }}</p>
        <div class="order-card__meta">
          <span class="order-card__meta-item">
            <AppIcon :name="fulfilmentIcon" :size="15" />
            <span>{{ channelLabel }} · {{ fulfillmentLabel }}</span>
          </span>
          <span class="order-card__meta-item">
            <AppIcon name="calendar" :size="15" />
            <span>{{ appointmentText }}</span>
          </span>
        </div>
      </div>

      <div class="order-card__amount">
        <span class="order-card__qty">共 {{ totalQuantity }} 件</span>
        <strong class="order-card__total">{{ formatMoney(order.amounts.totalCents) }}</strong>
        <RouterLink
          class="btn btn--ghost btn--sm order-card__link"
          :to="`/orders/${order.orderNo}`"
          :aria-label="`查看订单 ${order.orderNo} 详情`"
        >
          <span>查看详情</span>
          <AppIcon name="chevron-right" :size="15" />
        </RouterLink>
      </div>
    </div>
  </article>
</template>

<style scoped>
.order-card {
  padding: 16px 18px 16px 20px;
  border-radius: 26px;
  border-left: 6px solid var(--color-line-strong);
  min-width: 0;
  transition:
    transform 0.2s var(--ease-out),
    box-shadow 0.2s ease;
}
.order-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-lg);
}
.order-card--warn {
  border-left-color: var(--color-wheat);
}
.order-card--accent {
  border-left-color: var(--color-cocoa);
}
.order-card--info {
  border-left-color: var(--color-green);
}
.order-card--success {
  border-left-color: var(--color-green-deep);
}
.order-card--muted {
  border-left-color: #b8a796;
}
.order-card__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px 12px;
  flex-wrap: wrap;
}
.order-card__id {
  min-width: 0;
}
.order-card__no {
  font-family: var(--font-latin);
  font-size: 13.5px;
  font-weight: 800;
  letter-spacing: 0.03em;
  color: var(--color-cocoa-700);
  overflow-wrap: anywhere;
}
.order-card__time {
  margin-top: 2px;
  font-size: 12px;
  color: var(--color-text-soft);
  line-height: 1.5;
}
.order-card__badges {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
}
.order-card__body {
  margin-top: 12px;
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
}
.order-card__thumbs {
  display: flex;
  gap: 6px;
  flex: none;
}
.order-card__thumbs li {
  width: 62px;
  border-radius: 13px;
  overflow: hidden;
  border: 1px solid var(--color-line);
  background: var(--color-logo-bg);
}
.order-card__thumbs img {
  width: 100%;
  height: auto;
  aspect-ratio: 5 / 4;
  object-fit: cover;
}
.order-card__main {
  flex: 1 1 220px;
  min-width: 0;
}
.order-card__names {
  font-family: var(--font-display);
  font-size: 16.5px;
  font-weight: 800;
  line-height: 1.45;
  color: var(--color-cocoa-ink);
  overflow-wrap: anywhere;
}
.order-card__meta {
  margin-top: 6px;
  display: flex;
  flex-wrap: wrap;
  gap: 4px 14px;
}
.order-card__meta-item {
  display: inline-flex;
  align-items: flex-start;
  gap: 5px;
  font-size: 12.5px;
  line-height: 1.55;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}
.order-card__meta-item .app-icon {
  flex: none;
  margin-top: 2px;
  color: var(--color-cocoa);
}
.order-card__amount {
  flex: none;
  margin-left: auto;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 3px;
}
.order-card__qty {
  font-size: 12px;
  color: var(--color-text-soft);
}
.order-card__total {
  font-family: var(--font-latin);
  font-size: 22px;
  font-weight: 800;
  line-height: 1.2;
  color: var(--color-cocoa-700);
  font-variant-numeric: tabular-nums;
}
.order-card__link {
  margin-top: 3px;
  min-height: 38px;
  padding: 0 12px 0 14px;
  gap: 2px;
  background: var(--color-logo-bg);
}
@media (max-width: 640px) {
  .order-card {
    padding: 14px 14px 14px 16px;
    border-radius: 22px;
  }
  .order-card__amount {
    width: 100%;
    flex-direction: row;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px 10px;
    padding-top: 10px;
    border-top: 1px dashed var(--color-line);
    margin-left: 0;
  }
  .order-card__total {
    margin-right: auto;
    font-size: 20px;
  }
  .order-card__link {
    margin-top: 0;
  }
}
</style>
