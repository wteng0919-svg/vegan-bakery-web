<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import {
  ORDER_FILTER_OPTIONS,
  getOrderDisplayStatus,
  matchesOrderFilter,
} from '@/domain/orderStatus'
import { SHOW_DEV_TOOLS } from '@/config/runtime'
import { getErrorMessage, orderService } from '@/services'
import { useUiStore } from '@/stores/ui'
import type { Order, OrderFilter } from '@/types'
import AppIcon from '@/components/ui/AppIcon.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import OrderCard from '@/components/orders/OrderCard.vue'

const ui = useUiStore()

const orders = ref<Order[]>([])
const loading = ref(true)
const error = ref('')
const activeFilter = ref<OrderFilter>('all')
let requestSeq = 0

async function load(): Promise<void> {
  const seq = (requestSeq += 1)
  loading.value = true
  error.value = ''
  try {
    const result = await orderService.list()
    if (seq !== requestSeq) return
    orders.value = result
  } catch (err) {
    if (seq !== requestSeq) return
    error.value = getErrorMessage(err, '订单加载失败，请稍后再试')
  } finally {
    if (seq === requestSeq) loading.value = false
  }
}

onMounted(() => {
  void load()
})

const counts = computed<Record<OrderFilter, number>>(() => {
  const result: Record<OrderFilter, number> = {
    all: orders.value.length,
    unpaid: 0,
    active: 0,
    completed: 0,
    cancelled: 0,
  }
  for (const order of orders.value) {
    const group = getOrderDisplayStatus(order).filterGroup
    result[group] += 1
  }
  return result
})

const filteredOrders = computed(() =>
  orders.value.filter((order) => matchesOrderFilter(order, activeFilter.value)),
)

const emptyTitle = computed(() => {
  if (activeFilter.value === 'all') return '还没有订单'
  return '这个状态下暂时没有订单'
})

const emptyDescription = computed(() => {
  switch (activeFilter.value) {
    case 'unpaid':
      return '目前没有待支付的订单。提交订单后，待支付订单会出现在这里，可在预占到期前支付或取消。'
    case 'active':
      return '目前没有制作中、待自取、配送中或已发货的订单。'
    case 'completed':
      return '还没有已完成的订单。订单完成履约后会出现在这里。'
    case 'cancelled':
      return '没有已取消的订单。待支付订单取消或超时未支付后会自动归入这里。'
    default:
      return '去挑一份植物烘焙，提交后会在这里查看订单状态与后续操作。'
  }
})
</script>

<template>
  <div class="page-shell orders-page">
    <div class="container">
      <header class="orders-head">
        <div class="orders-head__copy">
          <p class="eyebrow">我的订单</p>
          <h1 class="page-title">我的订单</h1>
          <p class="page-desc">
            订单保存在服务端，仅显示当前访客身份创建的订单；刷新或重新打开页面后仍可查看。待支付订单超时未支付会自动取消并释放预占。
          </p>
        </div>
        <div v-if="SHOW_DEV_TOOLS" class="orders-head__actions">
          <button
            type="button"
            class="btn btn--ghost"
            data-testid="orders-reset"
            @click="ui.openResetDialog()"
          >
            <AppIcon name="refresh" :size="16" />
            <span>清理本机草稿</span>
          </button>
        </div>
      </header>

      <div class="notice orders-demo">
        <AppIcon name="info" :size="16" class="notice__icon" />
        <span>
          <strong>服务端订单：</strong>商品、金额、预占与订单状态均以服务端返回为准。订单状态由支付、制作、履约三个独立字段合成展示。
        </span>
      </div>

      <div class="orders-toolbar">
        <div class="orders-filters" role="group" aria-label="按状态筛选订单">
          <button
            v-for="option in ORDER_FILTER_OPTIONS"
            :key="option.value"
            type="button"
            class="chip orders-filter"
            :class="{ 'is-active': activeFilter === option.value }"
            :aria-pressed="activeFilter === option.value"
            :data-filter="option.value"
            @click="activeFilter = option.value"
          >
            <span>{{ option.label }}</span>
            <span class="orders-filter__count">{{ counts[option.value] }}</span>
          </button>
        </div>
        <p class="orders-toolbar__total" aria-live="polite">
          共 {{ counts.all }} 笔订单 · 当前显示 {{ filteredOrders.length }} 笔
        </p>
      </div>

      <div v-if="loading" class="orders-list" aria-hidden="true">
        <div v-for="n in 3" :key="n" class="skeleton orders-skeleton" />
      </div>
      <p v-if="loading" class="sr-only" role="status">正在读取订单…</p>

      <ErrorState
        v-else-if="error"
        title="订单没有加载出来"
        :message="error"
        retry-label="重新读取订单"
        @retry="load"
      />

      <EmptyState
        v-else-if="!filteredOrders.length"
        icon="note"
        :title="emptyTitle"
        :description="emptyDescription"
      >
        <RouterLink to="/" class="btn btn--wheat">
          <AppIcon name="cupcake" :size="17" />
          <span>去逛逛烘焙单</span>
        </RouterLink>
        <button
          v-if="activeFilter !== 'all' && orders.length > 0"
          type="button"
          class="btn btn--ghost"
          @click="activeFilter = 'all'"
        >
          查看全部订单
        </button>
      </EmptyState>

      <div v-else class="orders-list" role="list" aria-live="polite">
        <OrderCard
          v-for="order in filteredOrders"
          :key="order.orderNo"
          :order="order"
          role="listitem"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.orders-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 14px 24px;
  flex-wrap: wrap;
}
.orders-head__copy {
  min-width: 0;
  flex: 1 1 460px;
}
.orders-head__actions {
  flex: none;
}
.orders-demo {
  margin-top: 18px;
}
.orders-toolbar {
  margin-top: 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px 20px;
  flex-wrap: wrap;
}
.orders-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.orders-filter {
  padding-right: 8px;
  gap: 7px;
}
.orders-filter__count {
  display: inline-grid;
  place-items: center;
  min-width: 24px;
  height: 24px;
  padding: 0 6px;
  border-radius: var(--radius-pill);
  background: rgba(135, 82, 45, 0.1);
  color: var(--color-cocoa-700);
  font-family: var(--font-latin);
  font-size: 11.5px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}
.orders-filter.is-active .orders-filter__count {
  background: rgba(255, 249, 241, 0.22);
  color: #fff9f1;
}
.orders-toolbar__total {
  font-size: 12.5px;
  color: var(--color-text-soft);
}
.orders-list {
  margin-top: 16px;
  display: flex;
  flex-direction: column;
  gap: 13px;
}
.orders-skeleton {
  height: 142px;
  border-radius: 26px;
}
@media (max-width: 640px) {
  .orders-head__actions {
    width: 100%;
  }
  .orders-head__actions .btn {
    width: 100%;
  }
  .orders-filter {
    min-height: 38px;
    padding-left: 12px;
    font-size: 13px;
  }
  .orders-skeleton {
    height: 200px;
    border-radius: 22px;
  }
}
</style>
