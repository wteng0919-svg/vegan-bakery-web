<script setup lang="ts">
import { BRAND } from '@/config/brand'

withDefaults(
  defineProps<{
    eyebrow?: string
    title: string
    description: string
    primaryTo?: string
    primaryLabel?: string
    secondaryTo?: string
    secondaryLabel?: string
  }>(),
  {
    eyebrow: '404 · 迷路了',
    primaryTo: '/',
    primaryLabel: '回到首页',
    secondaryTo: '/orders',
    secondaryLabel: '查看我的订单',
  },
)

const brandName = BRAND.name
</script>

<template>
  <section class="not-found" data-testid="not-found">
    <div class="not-found__art" aria-hidden="true">
      <svg viewBox="0 0 420 260" class="not-found__svg">
        <defs>
          <linearGradient id="nf-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#FDF3E6" />
            <stop offset="1" stop-color="#F7DFC2" />
          </linearGradient>
        </defs>
        <rect x="10" y="10" width="400" height="240" rx="36" fill="url(#nf-bg)" />
        <path d="M68 152C74 82 136 34 224 28" fill="none" stroke="#DE9954" stroke-width="8" stroke-linecap="round" />
        <circle cx="322" cy="74" r="30" fill="#F6D2A2" />
        <path d="M292 92q10-10 20-5 6-9 16-6-6 9-15 10-9 1-21 1Z" fill="#87522D" opacity=".7" />
        <path d="M276 118q8-8 16-4 5-7 13-4-5 7-12 8-7 1-17 0Z" fill="#87522D" opacity=".55" />
        <text x="210" y="122" text-anchor="middle" font-size="60" font-weight="800" fill="#87522D" font-family="'Segoe UI', 'Microsoft YaHei', sans-serif" letter-spacing="4">404</text>
        <path d="M0 206c74-34 140-8 212 6 74 14 136-14 208-6v54H0Z" fill="#EFD4B2" />
        <path d="M0 224c84-26 158 10 236 8 68-2 124-18 184-10v38H0Z" fill="#7D7F4E" />
        <path d="M0 244c92-18 196 4 420-12v28H0Z" fill="#969768" />
        <path d="M128 198c8-14 22-18 36-18l4-26 24-18 26 16 6 28c12 2 22 8 28 18Z" fill="#FFF9F1" stroke="#87522D" stroke-width="5" stroke-linejoin="round" />
        <path d="M150 128c22-20 50-28 78-22" fill="none" stroke="#7D7F4E" stroke-width="6" stroke-linecap="round" />
        <path d="M158 120c8-16 24-22 42-18-6 16-22 24-42 18Z" fill="#7D7F4E" />
      </svg>
    </div>
    <p class="eyebrow">{{ eyebrow }}</p>
    <h1 class="not-found__title">{{ title }}</h1>
    <p class="not-found__desc">{{ description }}</p>
    <div class="not-found__actions">
      <RouterLink class="btn btn--primary btn--lg" :to="primaryTo">
        {{ primaryLabel }}
      </RouterLink>
      <RouterLink v-if="secondaryTo" class="btn btn--outline btn--lg" :to="secondaryTo">
        {{ secondaryLabel }}
      </RouterLink>
    </div>
    <p class="not-found__note">{{ brandName }} · 别担心，烤箱还在暖暖地工作。</p>
  </section>
</template>

<style scoped>
.not-found {
  max-width: 620px;
  margin: 0 auto;
  padding: 36px 0 28px;
  text-align: center;
}
.not-found__art {
  width: min(420px, 100%);
  margin: 0 auto 22px;
  border-radius: 36px;
  overflow: hidden;
  box-shadow: 0 26px 48px -30px rgba(92, 52, 28, 0.5);
}
.not-found__svg {
  display: block;
  width: 100%;
  height: auto;
}
.not-found__title {
  margin-top: 10px;
  font-family: var(--font-display);
  font-size: clamp(26px, 4vw, 34px);
  font-weight: 800;
  line-height: 1.3;
  color: var(--color-cocoa-ink);
  overflow-wrap: anywhere;
}
.not-found__desc {
  margin: 12px auto 0;
  max-width: 44ch;
  font-size: 15px;
  line-height: 1.8;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}
.not-found__actions {
  margin-top: 24px;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
}
.not-found__note {
  margin-top: 22px;
  font-size: 13px;
  color: var(--color-text-soft);
}
</style>
