<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { CHANNELS } from '@/config/commerce'
import { catalogService, getErrorMessage } from '@/services'
import type { CategoryFilter, Channel, Product } from '@/types'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import ProductCard from './ProductCard.vue'

const props = defineProps<{
  channel: Channel
  category: CategoryFilter
}>()

const emit = defineEmits<{ 'reset-category': [] }>()

const products = ref<Product[]>([])
const loading = ref(true)
const error = ref('')
let requestSeq = 0

const channelLabel = computed(() => CHANNELS[props.channel]?.label ?? '')

const emptyTitle = computed(() =>
  props.category === 'all' ? '这一栏正在准备中' : '这里暂时空空的',
)

const emptyDescription = computed(() => {
  if (props.channel === 'express' && (props.category === 'cake' || props.category === 'dessert')) {
    return '全国寄送通道仅提供适合常温运输的烘焙好物，鲜作蛋糕与甜点只在西安鲜作通道上架。'
  }
  if (props.channel === 'local' && props.category === 'bakery') {
    return '西安鲜作通道专注预约制鲜作与甜点，常温烘焙好物请到全国寄送通道查看。'
  }
  return '这个分类暂时没有上架的烘焙，换个分类或切换通道看看吧。'
})

async function load(): Promise<void> {
  const seq = (requestSeq += 1)
  loading.value = true
  error.value = ''
  try {
    const result = await catalogService.listProducts(props.channel, props.category)
    if (seq !== requestSeq) return
    products.value = result
  } catch (err) {
    if (seq !== requestSeq) return
    products.value = []
    error.value = getErrorMessage(err, '商品列表加载失败，请稍后再试')
  } finally {
    if (seq === requestSeq) loading.value = false
  }
}

function onEmptyAction(): void {
  if (props.category === 'all') {
    void load()
  } else {
    emit('reset-category')
  }
}

watch(
  () => [props.channel, props.category] as const,
  () => {
    void load()
  },
  { immediate: true },
)
</script>

<template>
  <div class="product-list" :aria-busy="loading">
    <div v-if="loading" class="product-grid" aria-hidden="true">
      <div v-for="n in 3" :key="n" class="skeleton-card">
        <div class="skeleton skeleton-card__img" />
        <div class="skeleton-card__body">
          <div class="skeleton skeleton-card__line skeleton-card__line--sm" />
          <div class="skeleton skeleton-card__line" />
          <div class="skeleton skeleton-card__line skeleton-card__line--md" />
          <div class="skeleton skeleton-card__line skeleton-card__line--btn" />
        </div>
      </div>
    </div>
    <p v-if="loading" class="sr-only" role="status">
      正在准备「{{ channelLabel }}」通道的烘焙单…
    </p>

    <ErrorState
      v-else-if="error"
      title="烘焙单加载失败"
      :message="error"
      retry-label="重新加载烘焙单"
      @retry="load"
    />

    <EmptyState
      v-else-if="!products.length"
      icon="cupcake"
      :title="emptyTitle"
      :description="emptyDescription"
    >
      <button type="button" class="btn btn--primary" @click="onEmptyAction">
        {{ category === 'all' ? '刷新看看' : '查看当前通道全部商品' }}
      </button>
    </EmptyState>

    <div
      v-else
      class="product-grid"
      :class="{ 'product-grid--single': products.length === 1 }"
      role="list"
      :aria-label="`${channelLabel}通道商品列表`"
    >
      <ProductCard
        v-for="product in products"
        :key="product.id"
        :product="product"
        role="listitem"
      />
    </div>
  </div>
</template>

<style scoped>
.product-list {
  min-height: 200px;
}
.product-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 22px;
  align-items: stretch;
}
.product-grid--single {
  grid-template-columns: minmax(0, 420px);
  justify-content: center;
}
.skeleton-card {
  background: var(--color-surface);
  border-radius: 30px;
  border: 1px solid rgba(135, 82, 45, 0.1);
  overflow: hidden;
}
.skeleton-card__img {
  width: 100%;
  aspect-ratio: 5 / 4;
  border-radius: 0;
}
.skeleton-card__body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 20px;
}
.skeleton-card__line {
  height: 18px;
  width: 92%;
}
.skeleton-card__line--sm {
  width: 34%;
  height: 14px;
}
.skeleton-card__line--md {
  width: 62%;
}
.skeleton-card__line--btn {
  margin-top: 10px;
  width: 100%;
  height: 46px;
  border-radius: var(--radius-pill);
}
@media (max-width: 1020px) {
  .product-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .product-grid--single {
    grid-template-columns: minmax(0, 420px);
  }
}
@media (max-width: 680px) {
  .product-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 18px;
  }
}
</style>
