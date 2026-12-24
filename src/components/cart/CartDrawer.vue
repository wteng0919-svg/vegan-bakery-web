<script setup lang="ts">
import { computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { EXPRESS_SCOPE_TEXT } from '@/config/commerce'
import { useCartStore } from '@/stores/cart'
import { useChannelStore } from '@/stores/channel'
import { useUiStore } from '@/stores/ui'
import { formatMoney } from '@/utils/money'
import AppDrawer from '@/components/ui/AppDrawer.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import CartLineItem from './CartLineItem.vue'

const route = useRoute()
const router = useRouter()
const ui = useUiStore()
const cartStore = useCartStore()
const channelStore = useChannelStore()

const drawerTitle = computed(() => `购物袋 · ${channelStore.config.label}`)
const channelNote = computed(() =>
  channelStore.channel === 'express'
    ? EXPRESS_SCOPE_TEXT
    : '支持到店自取或西安同城配送，鲜作按预约时段准备。',
)

function handleChange(key: string, quantity: number): void {
  cartStore.setQuantity(key, quantity)
}

function handleRemove(key: string): void {
  cartStore.removeItem(key)
}

function handleClear(): void {
  if (cartStore.isEmpty) return
  cartStore.clearCurrent()
  ui.notify({
    message: `已清空「${channelStore.config.label}」购物袋`,
    tone: 'info',
    duration: 2200,
  })
}

function continueShopping(): void {
  const wasHome = route.path === '/'
  ui.closeCart()
  if (wasHome) {
    window.setTimeout(() => {
      document.getElementById('products')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 280)
  } else {
    void router.push({ path: '/', hash: '#products' })
  }
}

async function goCheckout(): Promise<void> {
  if (cartStore.isEmpty) return
  ui.closeCart()
  if (route.path !== '/checkout') {
    await router.push('/checkout')
  }
}

watch(
  () => route.fullPath,
  () => {
    if (ui.cartOpen) ui.closeCart()
  },
)
</script>

<template>
  <AppDrawer
    :open="ui.cartOpen"
    :title="drawerTitle"
    :subtitle="`${channelStore.config.label}通道 · 独立购物袋`"
    width="460px"
    close-label="关闭购物袋"
    @close="ui.closeCart()"
  >
    <div class="cart-drawer">
      <div class="cart-channel" :class="`cart-channel--${channelStore.channel}`" aria-live="polite">
        <span class="cart-channel__icon">
          <AppIcon :name="channelStore.config.icon" :size="18" />
        </span>
        <div class="cart-channel__copy">
          <strong>{{ channelStore.config.eyebrow }}</strong>
          <p>{{ channelNote }}</p>
        </div>
      </div>

      <EmptyState
        v-if="cartStore.isEmpty"
        icon="bag"
        title="购物袋还是空的"
        :description="`当前是「${channelStore.config.label}」通道。两个通道的购物袋分开保存，切换通道不会合并。`"
        compact
      >
        <button type="button" class="btn btn--primary" @click="continueShopping">
          去挑一份喜欢的
        </button>
      </EmptyState>

      <template v-else>
        <div class="cart-toolbar">
          <p class="cart-toolbar__count">
            共 <strong>{{ cartStore.count }}</strong> 件 · {{ cartStore.items.length }} 种商品
          </p>
          <button type="button" class="btn btn--link btn--sm cart-clear" @click="handleClear">
            <AppIcon name="trash" :size="15" />
            <span>清空购物袋</span>
          </button>
        </div>

        <ul class="cart-list" aria-label="购物袋商品列表">
          <CartLineItem
            v-for="item in cartStore.items"
            :key="item.key"
            :item="item"
            @change="handleChange"
            @remove="handleRemove"
            @navigate="ui.closeCart()"
          />
        </ul>

        <div class="notice cart-note">
          <AppIcon name="info" :size="16" class="notice__icon" />
          <span>
            小计仅含商品与定制价差；<strong>运费与满减</strong>将在结算页由服务端实时试算。提交订单后会预占所选时段与库存，超时未支付将自动取消并释放预占。
          </span>
        </div>
      </template>
    </div>

    <template v-if="!cartStore.isEmpty" #footer>
      <div class="cart-foot">
        <div class="cart-foot__sum">
          <span>商品小计</span>
          <strong data-testid="cart-subtotal">{{ formatMoney(cartStore.subtotalCents) }}</strong>
        </div>
        <p class="cart-foot__hint">
          将只结算「{{ channelStore.config.label }}」通道的 {{ cartStore.count }} 件商品
        </p>
        <div class="cart-foot__actions">
          <button
            type="button"
            class="btn btn--primary btn--lg btn--block"
            data-testid="cart-checkout"
            @click="goCheckout"
          >
            <span>去结算</span>
            <AppIcon name="arrow-right" :size="18" />
          </button>
          <button type="button" class="btn btn--ghost btn--block" @click="continueShopping">
            继续选购
          </button>
        </div>
      </div>
    </template>
  </AppDrawer>
</template>

<style scoped>
.cart-drawer {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-top: 2px;
}
.cart-channel {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 11px 12px;
  border-radius: 18px;
  border: 1px solid var(--color-line);
  background: var(--color-wheat-wash);
}
.cart-channel--express {
  background: var(--color-green-pale);
  border-color: var(--color-success-line);
}
.cart-channel__icon {
  flex: none;
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: var(--color-surface);
  color: var(--color-cocoa);
  border: 1px solid var(--color-line);
}
.cart-channel--express .cart-channel__icon {
  color: var(--color-green-deep);
}
.cart-channel__copy {
  min-width: 0;
}
.cart-channel__copy strong {
  font-size: 13.5px;
  font-weight: 800;
  color: var(--color-cocoa-ink);
}
.cart-channel__copy p {
  margin-top: 2px;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}
.cart-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  padding: 0 2px;
}
.cart-toolbar__count {
  font-size: 13px;
  color: var(--color-text-soft);
}
.cart-toolbar__count strong {
  color: var(--color-cocoa-700);
  font-weight: 800;
}
.cart-clear {
  color: var(--color-text-soft);
  text-decoration: none;
  gap: 4px;
}
.cart-clear:hover {
  color: var(--color-danger);
}
.cart-list {
  display: flex;
  flex-direction: column;
}
.cart-note {
  margin-top: 4px;
  font-size: 12.5px;
}
.cart-foot__sum {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  font-size: 14px;
  font-weight: 700;
  color: var(--color-cocoa-700);
}
.cart-foot__sum strong {
  font-family: var(--font-latin);
  font-size: 26px;
  font-weight: 800;
  color: var(--color-cocoa-ink);
  font-variant-numeric: tabular-nums;
}
.cart-foot__hint {
  margin-top: 3px;
  font-size: 12.5px;
  color: var(--color-text-soft);
  line-height: 1.55;
}
.cart-foot__actions {
  margin-top: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.cart-foot__actions .btn--ghost {
  min-height: 44px;
}
</style>
