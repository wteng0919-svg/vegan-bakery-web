<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { formatMoney } from '@/utils/money'
import type { CartItem } from '@/types'
import AppIcon from '@/components/ui/AppIcon.vue'
import ProductImage from '@/components/ui/ProductImage.vue'
import QuantityStepper from '@/components/ui/QuantityStepper.vue'

const props = defineProps<{ item: CartItem }>()

const emit = defineEmits<{
  change: [key: string, quantity: number]
  remove: [key: string]
  navigate: []
}>()

function onQuantityChange(quantity: number): void {
  emit('change', props.item.key, quantity)
}
</script>

<template>
  <li class="cart-line" :data-testid="`cart-line-${item.skuId}`">
    <RouterLink
      :to="`/products/${item.productSlug}`"
      class="cart-line__thumb"
      :aria-label="`查看「${item.productName}」详情`"
      @click="emit('navigate')"
    >
      <ProductImage
        :image-url="item.imageUrl"
        :image-key="item.imageKey"
        :alt="`${item.productName} ${item.skuLabel}`"
        width="160"
        height="128"
        loading="lazy"
        :data-testid="`cart-line-image-${item.skuId}`"
      />
    </RouterLink>

    <div class="cart-line__main">
      <div class="cart-line__top">
        <div class="cart-line__heading">
          <RouterLink
            :to="`/products/${item.productSlug}`"
            class="cart-line__name"
            @click="emit('navigate')"
          >
            {{ item.productName }}
          </RouterLink>
          <p class="cart-line__spec">{{ item.skuLabel }}</p>
        </div>
        <button
          type="button"
          class="icon-btn cart-line__remove"
          :aria-label="`移除「${item.productName}」`"
          :title="`移除「${item.productName}」`"
          @click="emit('remove', item.key)"
        >
          <AppIcon name="trash" :size="17" />
        </button>
      </div>

      <ul
        v-if="item.customSummary.length"
        class="cart-line__customs"
        :aria-label="`${item.productName} 的定制内容`"
      >
        <li v-for="(line, index) in item.customSummary" :key="index">{{ line }}</li>
      </ul>
      <p v-else class="cart-line__default">默认配置，无额外定制</p>

      <div class="cart-line__bottom">
        <QuantityStepper
          :model-value="item.quantity"
          :min="1"
          :max="item.maxPerOrder"
          :subject="item.productName"
          @update:model-value="onQuantityChange"
        />
        <div class="cart-line__price">
          <span class="cart-line__unit">
            单价 {{ formatMoney(item.unitPriceCents) }}
            <template v-if="item.unitPriceCents !== item.basePriceCents">（含定制）</template>
          </span>
          <strong class="cart-line__subtotal">{{ formatMoney(item.unitPriceCents * item.quantity) }}</strong>
        </div>
      </div>

      <p v-if="item.quantity >= item.maxPerOrder" class="cart-line__limit">
        已达每单限购 {{ item.maxPerOrder }} 件
      </p>
    </div>
  </li>
</template>

<style scoped>
.cart-line {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px 0;
  border-bottom: 1px dashed var(--color-line);
}
.cart-line:last-child {
  border-bottom: 0;
}
.cart-line__thumb {
  flex: none;
  width: 86px;
  border-radius: 16px;
  overflow: hidden;
  background: var(--color-cream);
  border: 1px solid var(--color-line);
}
.cart-line__thumb img {
  width: 100%;
  height: auto;
  aspect-ratio: 5 / 4;
  object-fit: cover;
  transition: transform 0.3s var(--ease-out);
}
.cart-line__thumb:hover img {
  transform: scale(1.04);
}
.cart-line__main {
  flex: 1;
  min-width: 0;
}
.cart-line__top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 6px;
}
.cart-line__heading {
  min-width: 0;
}
.cart-line__name {
  display: inline-block;
  font-family: var(--font-display);
  font-size: 16px;
  font-weight: 800;
  line-height: 1.4;
  color: var(--color-cocoa-ink);
  overflow-wrap: anywhere;
}
.cart-line__name:hover {
  color: var(--color-cocoa);
  text-decoration: underline;
  text-underline-offset: 3px;
}
.cart-line__spec {
  margin-top: 2px;
  font-size: 12.5px;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}
.cart-line__remove {
  width: 36px;
  height: 36px;
  margin: -4px -6px 0 0;
  color: var(--color-text-soft);
}
.cart-line__remove:hover {
  background: var(--color-danger-bg);
  color: var(--color-danger);
}
.cart-line__customs {
  margin-top: 8px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 8px 10px;
  border-radius: 12px;
  background: rgba(253, 243, 230, 0.9);
  border: 1px solid var(--color-line);
  font-size: 12.5px;
  line-height: 1.55;
  color: var(--color-text-soft);
}
.cart-line__customs li {
  position: relative;
  padding-left: 11px;
  overflow-wrap: anywhere;
}
.cart-line__customs li::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0.68em;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--color-wheat-strong);
}
.cart-line__default {
  margin-top: 6px;
  font-size: 12.5px;
  color: var(--color-text-soft);
}
.cart-line__bottom {
  margin-top: 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}
.cart-line__price {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  line-height: 1.35;
  margin-left: auto;
}
.cart-line__unit {
  font-size: 11.5px;
  color: var(--color-text-soft);
}
.cart-line__subtotal {
  font-family: var(--font-latin);
  font-size: 16px;
  font-weight: 800;
  color: var(--color-cocoa-700);
  font-variant-numeric: tabular-nums;
}
.cart-line__limit {
  margin-top: 6px;
  font-size: 12px;
  color: var(--color-warn);
  line-height: 1.5;
}
@media (pointer: coarse) {
  .cart-line__remove {
    width: 42px;
    height: 42px;
    margin-top: -6px;
    margin-right: -8px;
  }
}
</style>
