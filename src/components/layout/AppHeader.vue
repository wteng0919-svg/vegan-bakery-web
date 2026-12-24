<script setup lang="ts">
import { computed, watch } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import { storeToRefs } from 'pinia'
import { BRAND } from '@/config/brand'
import { SHOW_DEV_TOOLS } from '@/config/runtime'
import { BRAND_ASSETS } from '@/utils/assets'
import { useCartStore } from '@/stores/cart'
import { useChannelStore } from '@/stores/channel'
import { useUiStore } from '@/stores/ui'
import AppDrawer from '@/components/ui/AppDrawer.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import ChannelSwitcher from './ChannelSwitcher.vue'

type SectionId = 'products' | 'story'

const route = useRoute()
const router = useRouter()
const ui = useUiStore()
const cartStore = useCartStore()
const channelStore = useChannelStore()
const { mobileMenuOpen } = storeToRefs(ui)
const { channel } = storeToRefs(channelStore)

const bagAria = computed(
  () => `打开购物袋，当前${channelStore.config.label}通道共 ${cartStore.count} 件商品`,
)

function scrollToSection(id: SectionId): void {
  const target = document.getElementById(id)
  if (!target) return
  target.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function onSectionClick(event: MouseEvent, id: SectionId): void {
  if (route.path === '/') {
    event.preventDefault()
    scrollToSection(id)
  }
}

function onMobileSectionClick(event: MouseEvent, id: SectionId): void {
  ui.closeMenu()
  if (route.path === '/') {
    event.preventDefault()
    window.setTimeout(() => scrollToSection(id), 280)
  }
}

async function goOrders(): Promise<void> {
  ui.closeMenu()
  await router.push('/orders')
}

/** 先让菜单抽屉完成关闭与焦点归还，再唤起重置弹窗，避免两个弹层同时管理 inert / 焦点 */
function openResetFromMenu(): void {
  if (!ui.mobileMenuOpen) return
  ui.closeMenu()
  window.setTimeout(() => {
    ui.openResetDialog()
  }, 340)
}

watch(
  () => route.fullPath,
  () => {
    if (ui.mobileMenuOpen) ui.closeMenu()
  },
)

watch(channel, () => {
  if (ui.cartOpen) ui.closeCart()
})
</script>

<template>
  <header class="site-header">
    <div class="container site-header__inner">
      <RouterLink to="/" class="brand-lockup" :aria-label="`${BRAND.name} 首页`" @click="ui.closeMenu()">
        <span class="brand-lockup__mark">
          <img
            :src="BRAND_ASSETS.logoMark"
            :alt="`${BRAND.name} 品牌标志`"
            width="626"
            height="353"
          />
        </span>
        <span class="brand-lockup__text">
          <span class="brand-lockup__name">{{ BRAND.name }}</span>
          <span class="brand-lockup__en">{{ BRAND.english }}</span>
        </span>
      </RouterLink>

      <nav class="desktop-nav" aria-label="主导航">
        <RouterLink to="/" class="nav-link" :class="{ 'is-active': route.path === '/' }">
          首页
        </RouterLink>
        <a
          href="/#products"
          class="nav-link"
          @click="onSectionClick($event, 'products')"
        >
          人气烘焙
        </a>
        <a href="/#story" class="nav-link" @click="onSectionClick($event, 'story')">品牌故事</a>
        <RouterLink
          to="/orders"
          class="nav-link"
          :class="{ 'is-active': route.path.startsWith('/orders') }"
        >
          我的订单
        </RouterLink>
      </nav>

      <div class="site-header__actions">
        <div class="header-channel">
          <ChannelSwitcher />
        </div>
        <button
          type="button"
          class="bag-btn"
          :class="{ 'has-items': cartStore.count > 0 }"
          :aria-label="bagAria"
          data-testid="open-cart"
          @click="ui.openCart()"
        >
          <AppIcon name="bag" :size="19" />
          <span class="bag-btn__label">购物袋</span>
          <span class="bag-btn__count" data-testid="cart-count" aria-hidden="true">
            {{ cartStore.count }}
          </span>
        </button>
        <button
          type="button"
          class="icon-btn menu-btn"
          aria-label="打开菜单"
          aria-controls="mobile-menu"
          :aria-expanded="mobileMenuOpen"
          data-testid="open-menu"
          @click="ui.openMenu()"
        >
          <AppIcon name="menu" :size="22" />
        </button>
      </div>
    </div>

    <div class="mobile-channel">
      <div class="container mobile-channel__inner">
        <ChannelSwitcher />
      </div>
    </div>

    <AppDrawer
      panel-id="mobile-menu"
      :open="mobileMenuOpen"
      title="菜单"
      :subtitle="`当前通道：${channelStore.config.label}`"
      width="360px"
      close-label="关闭菜单"
      @close="ui.closeMenu()"
    >
      <div class="mobile-menu">
        <div class="mobile-menu__brand">
          <img
            :src="BRAND_ASSETS.logoMark"
            :alt="`${BRAND.name} 品牌标志`"
            width="626"
            height="353"
          />
          <div>
            <p class="mobile-menu__name">{{ BRAND.name }}</p>
            <p class="mobile-menu__slogan">{{ BRAND.slogan }}</p>
          </div>
        </div>

        <nav class="mobile-menu__nav" aria-label="移动端导航">
          <RouterLink to="/" class="mobile-link" @click="ui.closeMenu()">
            <span class="mobile-link__icon"><AppIcon name="sun" :size="20" /></span>
            <span class="mobile-link__text">
              <strong>首页</strong>
              <small>品牌与本周烘焙单</small>
            </span>
            <AppIcon name="chevron-right" :size="18" class="mobile-link__arrow" />
          </RouterLink>
          <a
            href="/#products"
            class="mobile-link"
            @click="onMobileSectionClick($event, 'products')"
          >
            <span class="mobile-link__icon"><AppIcon name="cupcake" :size="20" /></span>
            <span class="mobile-link__text">
              <strong>人气烘焙</strong>
              <small>按当前通道查看商品</small>
            </span>
            <AppIcon name="chevron-right" :size="18" class="mobile-link__arrow" />
          </a>
          <a href="/#story" class="mobile-link" @click="onMobileSectionClick($event, 'story')">
            <span class="mobile-link__icon"><AppIcon name="sprout" :size="20" /></span>
            <span class="mobile-link__text">
              <strong>品牌故事</strong>
              <small>{{ BRAND.slogan }}</small>
            </span>
            <AppIcon name="chevron-right" :size="18" class="mobile-link__arrow" />
          </a>
          <button type="button" class="mobile-link" @click="goOrders">
            <span class="mobile-link__icon"><AppIcon name="note" :size="20" /></span>
            <span class="mobile-link__text">
              <strong>我的订单</strong>
              <small>查看订单状态与详情</small>
            </span>
            <span class="mobile-link__count" aria-hidden="true">订单</span>
            <AppIcon name="chevron-right" :size="18" class="mobile-link__arrow" />
          </button>
        </nav>

        <div class="mobile-menu__channel">
          <div class="mobile-menu__channel-head">
            <span class="mobile-menu__channel-icon">
              <AppIcon :name="channelStore.config.icon" :size="18" />
            </span>
            <div>
              <p class="mobile-menu__channel-title">{{ channelStore.config.eyebrow }}</p>
              <p class="mobile-menu__channel-desc">{{ channelStore.config.description }}</p>
            </div>
          </div>
          <p class="mobile-menu__channel-hint">两个通道的商品与购物袋相互独立，切换后列表、件数与结算同步变化。</p>
        </div>

        <button
          v-if="SHOW_DEV_TOOLS"
          type="button"
          class="btn btn--ghost btn--block"
          @click="openResetFromMenu"
        >
          <AppIcon name="refresh" :size="17" />
          <span>清理本机购物袋与草稿</span>
        </button>
        <p class="mobile-menu__demo">{{ BRAND.demoNotice }}</p>
      </div>
    </AppDrawer>
  </header>
</template>

<style scoped>
.site-header {
  position: sticky;
  top: 0;
  z-index: 50;
  background: var(--color-logo-bg);
  border-bottom: 1px solid rgba(135, 82, 45, 0.14);
  box-shadow: 0 10px 28px -26px rgba(92, 52, 28, 0.55);
}
.site-header__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  min-height: var(--header-h);
}
.brand-lockup {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  flex: none;
  border-radius: 16px;
  padding: 4px 6px 4px 2px;
  margin-left: -2px;
}
.brand-lockup__mark {
  width: 92px;
  flex: none;
}
.brand-lockup__mark img {
  width: 100%;
  height: auto;
}
.brand-lockup__text {
  display: flex;
  flex-direction: column;
  line-height: 1.15;
  min-width: 0;
}
.brand-lockup__name {
  font-family: var(--font-display);
  font-size: 21px;
  font-weight: 800;
  letter-spacing: 0.04em;
  color: var(--color-cocoa-700);
  white-space: nowrap;
}
.brand-lockup__en {
  margin-top: 3px;
  font-family: var(--font-latin);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.13em;
  text-transform: uppercase;
  color: var(--color-text-soft);
  white-space: nowrap;
}
.desktop-nav {
  display: flex;
  align-items: center;
  gap: 4px;
}
.nav-link {
  position: relative;
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 14px;
  border-radius: var(--radius-pill);
  font-size: 14.5px;
  font-weight: 700;
  color: var(--color-text-soft);
  transition:
    color 0.18s ease,
    background-color 0.18s ease;
}
.nav-link:hover {
  color: var(--color-cocoa-700);
  background: rgba(222, 153, 84, 0.14);
}
.nav-link.is-active {
  color: var(--color-cocoa-700);
  background: rgba(222, 153, 84, 0.2);
}
.site-header__actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: none;
}
.header-channel {
  width: 228px;
}
.bag-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-height: 44px;
  padding: 0 8px 0 15px;
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  border: 1.5px solid var(--color-line-strong);
  color: var(--color-cocoa-700);
  font-size: 14px;
  font-weight: 800;
  transition:
    background-color 0.18s ease,
    border-color 0.18s ease,
    box-shadow 0.18s ease;
}
.bag-btn:hover {
  background: var(--color-wheat-pale);
  border-color: var(--color-cocoa-300);
}
.bag-btn.has-items {
  background: var(--color-wheat-pale);
}
.bag-btn__label {
  white-space: nowrap;
}
.bag-btn__count {
  display: inline-grid;
  place-items: center;
  min-width: 26px;
  height: 26px;
  padding: 0 7px;
  border-radius: var(--radius-pill);
  background: #ead5bd;
  color: var(--color-cocoa-700);
  font-family: var(--font-latin);
  font-size: 12.5px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  transition:
    background-color 0.18s ease,
    color 0.18s ease;
}
.bag-btn.has-items .bag-btn__count {
  background: var(--color-cocoa);
  color: #fff9f1;
}
.menu-btn {
  display: none;
  background: var(--color-surface);
  border: 1.5px solid var(--color-line);
}
.mobile-channel {
  display: none;
  border-top: 1px dashed rgba(135, 82, 45, 0.16);
  background: var(--color-logo-bg);
}
.mobile-channel__inner {
  display: flex;
  justify-content: center;
  padding: 8px 0 10px;
}
.mobile-channel .channel-switch {
  max-width: 330px;
}

/* 移动菜单内容 */
.mobile-menu {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding-top: 4px;
}
.mobile-menu__brand {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border-radius: 20px;
  background: var(--color-surface);
  border: 1px solid var(--color-line);
}
.mobile-menu__brand img {
  width: 84px;
  height: auto;
  flex: none;
}
.mobile-menu__name {
  font-family: var(--font-display);
  font-size: 20px;
  font-weight: 800;
  color: var(--color-cocoa-700);
  line-height: 1.3;
}
.mobile-menu__slogan {
  margin-top: 2px;
  font-size: 13px;
  font-weight: 700;
  color: var(--color-green-deep);
  letter-spacing: 0.04em;
}
.mobile-menu__nav {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.mobile-link {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 62px;
  padding: 10px 12px;
  border-radius: 18px;
  background: var(--color-surface);
  border: 1px solid var(--color-line);
  text-align: left;
  color: var(--color-text);
  transition:
    border-color 0.18s ease,
    background-color 0.18s ease;
}
.mobile-link:hover {
  border-color: var(--color-line-strong);
  background: var(--color-surface-strong);
}
.mobile-link__icon {
  width: 40px;
  height: 40px;
  display: grid;
  place-items: center;
  flex: none;
  border-radius: 14px;
  background: var(--color-wheat-pale);
  color: var(--color-cocoa);
}
.mobile-link__text {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
  line-height: 1.35;
}
.mobile-link__text strong {
  font-size: 15.5px;
  font-weight: 800;
  color: var(--color-cocoa-ink);
}
.mobile-link__text small {
  margin-top: 2px;
  font-size: 12.5px;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}
.mobile-link__count {
  flex: none;
  font-size: 11px;
  font-weight: 800;
  color: var(--color-green-deep);
  background: var(--color-green-soft);
  border-radius: var(--radius-pill);
  padding: 3px 8px;
}
.mobile-link__arrow {
  flex: none;
  color: var(--color-cocoa-300);
}
.mobile-menu__channel {
  padding: 14px;
  border-radius: 20px;
  background: var(--color-wheat-wash);
  border: 1px solid var(--color-line);
}
.mobile-menu__channel-head {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}
.mobile-menu__channel-icon {
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  flex: none;
  border-radius: 50%;
  background: var(--color-wheat-pale);
  color: var(--color-cocoa);
}
.mobile-menu__channel-title {
  font-size: 14.5px;
  font-weight: 800;
  color: var(--color-cocoa-ink);
}
.mobile-menu__channel-desc {
  margin-top: 2px;
  font-size: 13px;
  line-height: 1.65;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}
.mobile-menu__channel-hint {
  margin-top: 9px;
  padding-top: 9px;
  border-top: 1px dashed var(--color-line-strong);
  font-size: 12px;
  line-height: 1.6;
  color: var(--color-text-soft);
}
.mobile-menu__demo {
  font-size: 12px;
  line-height: 1.6;
  color: var(--color-text-soft);
  text-align: center;
  padding: 0 4px 8px;
}

@media (max-width: 1080px) {
  .header-channel {
    width: 204px;
  }
  .channel-switch--header {
    min-width: 0;
  }
  .header-channel :deep(.channel-switch__btn) {
    padding: 0 9px;
    font-size: 12.5px;
  }
  .nav-link {
    padding: 0 10px;
    font-size: 14px;
  }
}

@media (max-width: 960px) {
  .desktop-nav,
  .header-channel {
    display: none;
  }
  .menu-btn {
    display: inline-flex;
  }
  .mobile-channel {
    display: block;
  }
  .site-header__inner {
    min-height: 64px;
    gap: 10px;
  }
}

@media (max-width: 560px) {
  .brand-lockup__mark {
    width: 82px;
  }
  .brand-lockup__name {
    font-size: 20px;
  }
  .bag-btn__label {
    display: none;
  }
  .bag-btn {
    padding: 0 7px 0 12px;
    gap: 5px;
  }
}

@media (max-width: 380px) {
  .brand-lockup__mark {
    width: 68px;
  }
  .brand-lockup__name {
    font-size: 18px;
  }
  .brand-lockup__en {
    font-size: 9px;
  }
  .bag-btn {
    padding: 0 5px 0 10px;
  }
}
</style>
