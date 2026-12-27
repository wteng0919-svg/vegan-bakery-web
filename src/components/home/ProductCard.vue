<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { FULFILLMENTS, getCategoryLabel } from '@/config/commerce'
import { getDefaultCustomizations, getDefaultSkuForChannel } from '@/domain/sku'
import { useCartStore } from '@/stores/cart'
import { useChannelStore } from '@/stores/channel'
import { useUiStore } from '@/stores/ui'
import { resolveProductImageSource } from '@/utils/assets'
import { formatMoney } from '@/utils/money'
import type { Product } from '@/types'
import AppIcon from '@/components/ui/AppIcon.vue'
import ProductImage from '@/components/ui/ProductImage.vue'

const props = defineProps<{ product: Product }>()

const cartStore = useCartStore()
const channelStore = useChannelStore()
const ui = useUiStore()
const router = useRouter()

const sku = computed(
  () => getDefaultSkuForChannel(props.product, channelStore.channel) ?? props.product.skus[0],
)
const detailTo = computed(() => `/products/${props.product.slug}`)
const imageSource = computed(() => resolveProductImageSource(props.product, sku.value))
const categoryLabel = computed(() =>
  getCategoryLabel(props.product.category, props.product.categoryName),
)
const fulfillmentText = computed(() => {
  if (channelStore.channel === 'express') return '仅寄常温好物'
  return sku.value.fulfillments
    .filter((item) => item !== 'express')
    .map((item) => FULFILLMENTS[item].shortLabel)
    .join(' · ')
})

function onCardClick(event: MouseEvent): void {
  const target = event.target as HTMLElement | null
  if (target?.closest('a, button')) return
  void router.push(detailTo.value)
}

function quickAdd(): void {
  if (!sku.value) return
  const result = cartStore.addItem(
    props.product,
    sku.value,
    getDefaultCustomizations(sku.value),
    1,
  )
  if (result.ok) {
    ui.notify({
      message: result.message,
      tone: 'success',
      actionLabel: '打开购物袋',
      action: () => ui.openCart(),
    })
  } else {
    ui.notify({
      message: result.message,
      tone: 'warn',
      actionLabel: '查看购物袋',
      action: () => ui.openCart(),
    })
  }
}
</script>

<template>
  <article
    class="product-card"
    data-testid="product-card"
    :data-slug="product.slug"
    :data-channel="channelStore.channel"
    @click="onCardClick"
  >
    <div class="product-card__media">
      <RouterLink
        :to="detailTo"
        class="product-card__image-link"
        :aria-label="`查看「${product.name}」详情`"
      >
        <ProductImage
          :image-url="imageSource.imageUrl"
          :image-key="imageSource.imageKey"
          :alt="imageSource.alt"
          width="800"
          height="640"
          sizes="(max-width: 680px) 100vw, (max-width: 1020px) 50vw, 33vw"
          loading="lazy"
          :data-testid="`product-image-${product.slug}`"
        />
      </RouterLink>
      <span v-if="product.badge" class="badge badge--wheat product-card__badge">
        {{ product.badge }}
      </span>
      <span v-if="categoryLabel" class="badge badge--surface product-card__category">
        {{ categoryLabel }}
      </span>
    </div>

    <div class="product-card__body">
      <div class="product-card__meta">
        <span class="badge badge--green">{{ channelStore.config.label }}</span>
        <span class="product-card__fulfil">
          <AppIcon :name="channelStore.channel === 'express' ? 'truck' : 'store'" :size="14" />
          {{ fulfillmentText }}
        </span>
      </div>

      <RouterLink :to="detailTo" class="product-card__title-link">
        <h3 class="product-card__name">{{ product.name }}</h3>
      </RouterLink>
      <p class="product-card__tagline">{{ product.tagline }}</p>

      <p class="product-card__spec">
        <AppIcon name="box" :size="15" />
        <span>{{ sku.specLabel }}</span>
      </p>

      <div class="product-card__foot">
        <div class="product-card__price">
          <span class="product-card__price-label">商品价</span>
          <strong>{{ formatMoney(sku.priceCents) }}</strong>
        </div>
        <button
          type="button"
          class="btn btn--primary product-card__add"
          :aria-label="`将「${product.name}」加入${channelStore.config.label}购物袋`"
          :data-testid="`quick-add-${product.slug}`"
          @click="quickAdd"
        >
          <AppIcon name="plus" :size="17" />
          <span>加入购物袋</span>
        </button>
      </div>
    </div>
  </article>
</template>

<style scoped>
.product-card {
  cursor: pointer;
  display: flex;
  flex-direction: column;
  min-width: 0;
  background: var(--color-surface);
  border-radius: 30px;
  border: 1px solid rgba(135, 82, 45, 0.13);
  overflow: hidden;
  box-shadow: var(--shadow-md);
  transition:
    transform 0.25s var(--ease-out),
    box-shadow 0.25s ease,
    border-color 0.25s ease;
}
.product-card:hover {
  transform: translateY(-4px);
  border-color: rgba(135, 82, 45, 0.26);
  box-shadow: var(--shadow-lg);
}
.product-card__media {
  position: relative;
  background: var(--color-logo-bg);
  overflow: hidden;
}
.product-card__image-link {
  display: block;
  aspect-ratio: 5 / 4;
  overflow: hidden;
}
.product-card__image-link img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.45s var(--ease-out);
}
.product-card:hover .product-card__image-link img {
  transform: scale(1.035);
}
.product-card__badge {
  position: absolute;
  left: 14px;
  top: 14px;
  z-index: 1;
  box-shadow: 0 6px 14px -8px rgba(92, 52, 28, 0.45);
}
.product-card__category {
  position: absolute;
  right: 14px;
  top: 14px;
  z-index: 1;
  max-width: calc(100% - 28px);
  white-space: normal;
  overflow-wrap: anywhere;
  text-align: right;
}
.product-card__body {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 16px 20px 20px;
  min-width: 0;
}
.product-card__meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 8px;
}
.product-card__fulfil {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--color-text-soft);
  line-height: 1.4;
}
.product-card__fulfil .app-icon {
  color: var(--color-green-deep);
}
.product-card__title-link {
  display: inline-block;
  margin-top: 10px;
  align-self: flex-start;
  border-radius: 8px;
}
.product-card__name {
  font-family: var(--font-display);
  font-size: 23px;
  font-weight: 800;
  line-height: 1.32;
  letter-spacing: 0.01em;
  color: var(--color-cocoa-ink);
  overflow-wrap: anywhere;
}
.product-card__title-link:hover .product-card__name {
  color: var(--color-cocoa);
}
.product-card__tagline {
  margin-top: 6px;
  font-size: 14px;
  line-height: 1.65;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}
.product-card__spec {
  margin-top: 12px;
  display: inline-flex;
  align-items: flex-start;
  gap: 6px;
  align-self: flex-start;
  padding: 6px 11px;
  border-radius: 12px;
  background: rgba(253, 243, 230, 0.86);
  border: 1px solid var(--color-line);
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.5;
  color: var(--color-cocoa-700);
  overflow-wrap: anywhere;
}
.product-card__spec .app-icon {
  flex: none;
  margin-top: 1px;
  color: var(--color-cocoa);
}
.product-card__foot {
  margin-top: auto;
  padding-top: 18px;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
}
.product-card__price {
  display: flex;
  flex-direction: column;
  line-height: 1.15;
}
.product-card__price-label {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--color-text-soft);
  letter-spacing: 0.06em;
}
.product-card__price strong {
  margin-top: 2px;
  font-family: var(--font-latin);
  font-size: 26px;
  font-weight: 800;
  color: var(--color-cocoa-700);
  font-variant-numeric: tabular-nums;
}
.product-card__add {
  min-height: 44px;
  padding: 0 16px;
  font-size: 14px;
  gap: 5px;
}
@media (max-width: 1020px) {
  .product-card__name {
    font-size: 21px;
  }
}
@media (max-width: 400px) {
  .product-card__body {
    padding: 14px 16px 18px;
  }
  .product-card__foot {
    align-items: center;
  }
}
</style>
