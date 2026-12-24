<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import { BRAND } from '@/config/brand'
import { CHANNEL_ORDER, CHANNELS } from '@/config/commerce'
import { SHOW_DEV_TOOLS } from '@/config/runtime'
import { BRAND_ASSETS } from '@/utils/assets'
import { useChannelStore } from '@/stores/channel'
import { useUiStore } from '@/stores/ui'
import type { Channel } from '@/types'
import AppIcon from '@/components/ui/AppIcon.vue'

type SectionId = 'products' | 'story'

const route = useRoute()
const router = useRouter()
const ui = useUiStore()
const channelStore = useChannelStore()

const year = new Date().getFullYear()
const channels = computed(() => CHANNEL_ORDER.map((id) => CHANNELS[id]))

function scrollToSection(id: SectionId): void {
  const target = document.getElementById(id)
  if (!target) return
  target.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function onHomeClick(event: MouseEvent): void {
  if (route.path === '/') {
    event.preventDefault()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
}

function onSectionClick(event: MouseEvent, id: SectionId): void {
  if (route.path === '/') {
    event.preventDefault()
    scrollToSection(id)
  }
}

async function switchChannel(next: Channel): Promise<void> {
  const changed = next !== channelStore.channel
  if (changed) {
    channelStore.setChannel(next)
    ui.notify({
      message: `已切换到「${CHANNELS[next].label}」通道`,
      tone: 'info',
      duration: 2200,
      actionLabel: '去逛逛',
      action: () => {
        void goProducts()
      },
    })
  }
  await goProducts()
}

async function goProducts(): Promise<void> {
  if (route.path === '/') {
    scrollToSection('products')
  } else {
    await router.push({ path: '/', hash: '#products' })
  }
}
</script>

<template>
  <footer class="site-footer">
    <div class="site-footer__wave" aria-hidden="true">
      <svg viewBox="0 0 1440 64" preserveAspectRatio="none">
        <path
          d="M0 40C210 4 390 62 690 40 1000 18 1180 2 1440 34V64H0Z"
          fill="#4d2c18"
        />
      </svg>
    </div>

    <div class="site-footer__body">
      <div class="container site-footer__grid">
        <div class="footer-brand">
          <div class="footer-brand__lockup">
            <span class="footer-brand__logo">
              <img
                :src="BRAND_ASSETS.logoMark"
                :alt="`${BRAND.name} 品牌标志`"
                width="626"
                height="353"
                loading="lazy"
              />
            </span>
            <div>
              <p class="footer-brand__name">{{ BRAND.name }}</p>
              <p class="footer-brand__en">{{ BRAND.english }}</p>
            </div>
          </div>
          <p class="footer-brand__slogan">{{ BRAND.slogan }}</p>
          <p class="footer-brand__desc">
            用植物原料认真手作的小小烘焙岛。西安鲜作预约自取或同城配送，也有适合常温寄送的日常好物。
          </p>
          <p class="footer-brand__demo">
            <AppIcon name="info" :size="15" />
            <span>{{ BRAND.demoNotice }}</span>
          </p>
        </div>

        <nav class="footer-col" aria-label="页脚导航">
          <h3 class="footer-col__title">逛一逛</h3>
          <ul class="footer-links">
            <li>
              <a href="/" @click="onHomeClick">首页</a>
            </li>
            <li>
              <a href="/#products" @click="onSectionClick($event, 'products')">人气烘焙</a>
            </li>
            <li>
              <a href="/#story" @click="onSectionClick($event, 'story')">品牌故事</a>
            </li>
            <li>
              <RouterLink to="/orders">我的订单</RouterLink>
            </li>
          </ul>
        </nav>

        <div class="footer-col">
          <h3 class="footer-col__title">销售通道</h3>
          <div class="footer-channels">
            <button
              v-for="item in channels"
              :key="item.id"
              type="button"
              class="footer-channel"
              :class="{ 'is-active': channelStore.channel === item.id }"
              :aria-pressed="channelStore.channel === item.id"
              @click="switchChannel(item.id)"
            >
              <AppIcon :name="item.icon" :size="18" />
              <span class="footer-channel__text">
                <strong>{{ item.label }}</strong>
                <small>{{
                  item.id === 'local' ? '到店自取 · 同城配送' : '全国快递 · 仅寄常温好物'
                }}</small>
              </span>
            </button>
          </div>
          <p class="footer-col__note">两个通道的商品与购物袋相互独立，不会合并结算。</p>
        </div>

        <div class="footer-col footer-col--demo">
          <h3 class="footer-col__title">服务说明</h3>
          <p class="footer-col__text">
            顾客端已接入素屿·暖焙服务：商品、可预约时段、结算报价与订单均由服务端返回并保存。目前不接入真实微信支付、地图或物流，不构成真实营业承诺。
          </p>
          <button
            v-if="SHOW_DEV_TOOLS"
            type="button"
            class="btn footer-reset"
            data-testid="reset-demo-footer"
            @click="ui.openResetDialog()"
          >
            <AppIcon name="refresh" :size="16" />
            <span>清理本机购物袋与草稿</span>
          </button>
        </div>
      </div>

      <div class="container footer-bottom">
        <p class="footer-bottom__copy">
          © {{ year }} {{ BRAND.name }} · {{ BRAND.english }} · {{ BRAND.slogan }}
        </p>
        <p class="footer-bottom__note">演示环境 · 不构成真实销售、支付或配送承诺</p>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.site-footer {
  position: relative;
  color: var(--color-text-on-dark);
  background: #4d2c18;
}
.site-footer__wave {
  height: 54px;
  margin-bottom: -1px;
  background: transparent;
  overflow: hidden;
  line-height: 0;
}
.site-footer__wave svg {
  width: 100%;
  height: 100%;
  display: block;
}
.site-footer__body {
  background:
    radial-gradient(circle at 86% 12%, rgba(222, 153, 84, 0.18), transparent 34%),
    radial-gradient(circle at 8% 92%, rgba(125, 127, 78, 0.22), transparent 36%),
    linear-gradient(180deg, #4d2c18, #422513);
  padding: 44px 0 26px;
}
.site-footer__grid {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(0, 0.75fr) minmax(0, 1.1fr) minmax(0, 1.15fr);
  gap: 34px;
}
.footer-brand__lockup {
  display: flex;
  align-items: center;
  gap: 12px;
}
.footer-brand__logo {
  display: inline-flex;
  padding: 5px 9px;
  border-radius: 16px;
  background: var(--color-logo-bg);
  flex: none;
}
.footer-brand__logo img {
  width: 92px;
  height: auto;
}
.footer-brand__name {
  font-family: var(--font-display);
  font-size: 23px;
  font-weight: 800;
  letter-spacing: 0.04em;
  color: #fff8ee;
  line-height: 1.25;
}
.footer-brand__en {
  margin-top: 2px;
  font-family: var(--font-latin);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--color-text-on-dark-soft);
}
.footer-brand__slogan {
  margin-top: 16px;
  font-family: var(--font-display);
  font-size: 18px;
  font-weight: 800;
  letter-spacing: 0.08em;
  color: var(--color-wheat-soft);
}
.footer-brand__desc {
  margin-top: 8px;
  max-width: 34ch;
  font-size: 13.5px;
  line-height: 1.8;
  color: var(--color-text-on-dark-soft);
  overflow-wrap: anywhere;
}
.footer-brand__demo {
  margin-top: 14px;
  display: inline-flex;
  align-items: flex-start;
  gap: 6px;
  padding: 7px 11px;
  border-radius: 12px;
  background: rgba(255, 248, 238, 0.08);
  border: 1px solid rgba(255, 248, 238, 0.14);
  font-size: 12px;
  line-height: 1.55;
  color: var(--color-text-on-dark-soft);
}
.footer-brand__demo .app-icon {
  margin-top: 2px;
  flex: none;
  color: var(--color-wheat-soft);
}
.footer-col__title {
  font-family: var(--font-display);
  font-size: 15px;
  font-weight: 800;
  letter-spacing: 0.1em;
  color: var(--color-wheat-soft);
  margin-bottom: 14px;
}
.footer-links {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.footer-links a {
  display: inline-flex;
  align-items: center;
  min-height: 40px;
  padding: 0 4px;
  margin-left: -4px;
  font-size: 14.5px;
  font-weight: 600;
  color: #f7e6d3;
  border-radius: 8px;
  transition: color 0.18s ease;
}
.footer-links a:hover {
  color: var(--color-wheat-soft);
}
.footer-channels {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.footer-channel {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 9px 11px;
  border-radius: 15px;
  border: 1px solid rgba(255, 248, 238, 0.18);
  background: rgba(255, 248, 238, 0.05);
  color: #f7e6d3;
  text-align: left;
  transition:
    background-color 0.18s ease,
    border-color 0.18s ease;
}
.footer-channel:hover {
  background: rgba(255, 248, 238, 0.1);
  border-color: rgba(242, 200, 148, 0.55);
}
.footer-channel.is-active {
  background: rgba(222, 153, 84, 0.2);
  border-color: var(--color-wheat-soft);
  color: #fff8ee;
}
.footer-channel__text {
  display: flex;
  flex-direction: column;
  min-width: 0;
  line-height: 1.35;
}
.footer-channel__text strong {
  font-size: 14px;
  font-weight: 800;
}
.footer-channel__text small {
  margin-top: 2px;
  font-size: 11.5px;
  color: var(--color-text-on-dark-soft);
  overflow-wrap: anywhere;
}
.footer-col__note {
  margin-top: 10px;
  font-size: 12px;
  line-height: 1.65;
  color: rgba(242, 220, 196, 0.82);
}
.footer-col__text {
  font-size: 13.5px;
  line-height: 1.8;
  color: var(--color-text-on-dark-soft);
  overflow-wrap: anywhere;
}
.footer-reset {
  margin-top: 14px;
  min-height: 42px;
  font-size: 13.5px;
  background: rgba(255, 248, 238, 0.08);
  border-color: rgba(255, 248, 238, 0.34);
  color: #fff8ee;
}
.footer-reset:hover {
  background: rgba(222, 153, 84, 0.24);
  border-color: var(--color-wheat-soft);
}
.footer-bottom {
  margin-top: 34px;
  padding-top: 18px;
  border-top: 1px solid rgba(255, 248, 238, 0.14);
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 20px;
  font-size: 12.5px;
  color: rgba(242, 220, 196, 0.85);
}
.footer-bottom__note {
  color: rgba(242, 220, 196, 0.72);
}
.site-footer a:focus-visible,
.site-footer button:focus-visible {
  outline-color: var(--color-wheat-soft);
}

@media (max-width: 1020px) {
  .site-footer__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 30px 28px;
  }
}

@media (max-width: 620px) {
  .site-footer__wave {
    height: 34px;
  }
  .site-footer__body {
    padding: 30px 0 22px;
  }
  .site-footer__grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 26px;
  }
  .footer-brand__logo img {
    width: 84px;
  }
  .footer-links {
    flex-direction: row;
    flex-wrap: wrap;
    gap: 4px 18px;
  }
  .footer-channels {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 8px;
  }
  .footer-bottom {
    margin-top: 26px;
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
