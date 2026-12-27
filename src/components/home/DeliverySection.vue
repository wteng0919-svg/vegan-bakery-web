<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { CHANNELS, EXPRESS_SCOPE_TEXT } from '@/config/commerce'
import { useChannelStore } from '@/stores/channel'
import { useOptionsStore } from '@/stores/options'
import { useUiStore } from '@/stores/ui'
import type { Channel } from '@/types'
import AppIcon from '@/components/ui/AppIcon.vue'
import type { IconName } from '@/components/ui/icons'

interface DeliveryFeature {
  icon: IconName
  title: string
  text: string
}

const channelStore = useChannelStore()
const optionsStore = useOptionsStore()
const ui = useUiStore()

onMounted(() => {
  void optionsStore.load()
})

const windowDays = computed(() => optionsStore.options?.booking.windowDays ?? null)
const localPromotion = computed(() => optionsStore.promotionFor('local'))
const expressPromotion = computed(() => optionsStore.promotionFor('express'))

const localFeatures = computed<DeliveryFeature[]>(() => [
  {
    icon: 'store',
    title: '到店自取',
    text: '到素屿·暖焙门店，在预约时段取走新鲜手作。',
  },
  {
    icon: 'scooter',
    title: '西安同城配送',
    text: '按可用配送片区预约配送日期与时段，运费与时段余量以服务端返回为准。',
  },
  {
    icon: 'calendar',
    title: '提前预订',
    text: windowDays.value
      ? `鲜作需提前预订，可查看未来 ${windowDays.value} 天内的时段与剩余名额。`
      : '鲜作需提前预订，可查看可预约时段与剩余名额。',
  },
])

const expressFeatures = computed<DeliveryFeature[]>(() => [
  {
    icon: 'truck',
    title: '全国快递',
    text: EXPRESS_SCOPE_TEXT + '。',
  },
  {
    icon: 'calendar',
    title: '预计发货日',
    text: windowDays.value
      ? `可选未来 ${windowDays.value} 天内的预计发货日，不承诺固定到达日期。`
      : '可选择预计发货日，不承诺固定到达日期。',
  },
  {
    icon: 'box',
    title: '待寄样确认',
    text: '常温烘焙好物支持预计发货日，具体商品与规则以服务端返回为准。',
  },
])

function choose(next: Channel): void {
  if (channelStore.channel !== next) {
    channelStore.setChannel(next)
    ui.notify({
      message: `已切换到「${CHANNELS[next].label}」通道`,
      tone: 'info',
      duration: 2200,
    })
  }
  document.getElementById('products')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
</script>

<template>
  <section class="delivery-section" aria-labelledby="delivery-title">
    <div class="container">
      <div class="delivery-panel">
        <div class="delivery-decor" aria-hidden="true">
          <span class="delivery-decor__sun" />
          <svg viewBox="0 0 1440 260" preserveAspectRatio="none">
            <path
              d="M0 150c220-70 430 40 720 12s480-112 720-40v138H0Z"
              fill="#DE9954"
              opacity=".18"
            />
            <path
              d="M0 196c260-52 480 38 760 8 250-26 450-58 680-22v78H0Z"
              fill="#7D7F4E"
              opacity=".3"
            />
          </svg>
        </div>

        <div class="delivery-head">
          <div class="delivery-head__copy">
            <p class="eyebrow eyebrow--light">配送与自取</p>
            <h2 id="delivery-title" class="delivery-title">两种方式，把心意送到你手上</h2>
            <p class="delivery-sub">
              在页头或商品区切换通道。两个通道的商品、购物袋与结算相互独立，不会隐式合并。
            </p>
          </div>
          <div class="delivery-stamp" aria-hidden="true">
            <AppIcon name="wheat" :size="24" />
            <span>西安鲜作<br />全国寄送</span>
          </div>
        </div>

        <div class="delivery-cards">
          <article class="delivery-card delivery-card--local">
            <header class="delivery-card__head">
              <span class="delivery-card__icon"><AppIcon name="store" :size="24" /></span>
              <div class="delivery-card__heading">
                <p class="delivery-card__kicker">通道一 · 西安鲜作</p>
                <h3 class="delivery-card__title">自取，或同城送到家</h3>
              </div>
              <span v-if="channelStore.channel === 'local'" class="badge badge--wheat">当前通道</span>
            </header>
            <p class="delivery-card__desc">
              莓好时光、森林可可与柠檬云朵仅在西安鲜作通道上架，按预约小批量制作。
            </p>
            <p v-if="localPromotion" class="delivery-card__promo">
              <AppIcon name="sparkles" :size="14" />
              <span>当前优惠：{{ localPromotion.label }}（以结算页服务端试算为准）</span>
            </p>
            <ul class="delivery-features">
              <li v-for="feature in localFeatures" :key="feature.title">
                <span class="delivery-features__icon"><AppIcon :name="feature.icon" :size="18" /></span>
                <div>
                  <strong>{{ feature.title }}</strong>
                  <p>{{ feature.text }}</p>
                </div>
              </li>
            </ul>
            <button type="button" class="btn btn--wheat btn--block" @click="choose('local')">
              <span>{{ channelStore.channel === 'local' ? '在西安鲜作里挑选' : '切换到西安鲜作通道' }}</span>
              <AppIcon name="arrow-right" :size="17" />
            </button>
          </article>

          <article class="delivery-card delivery-card--express">
            <header class="delivery-card__head">
              <span class="delivery-card__icon delivery-card__icon--green">
                <AppIcon name="truck" :size="24" />
              </span>
              <div class="delivery-card__heading">
                <p class="delivery-card__kicker delivery-card__kicker--green">通道二 · 全国寄送</p>
                <h3 class="delivery-card__title">常温好物，寄给远方的朋友</h3>
              </div>
              <span v-if="channelStore.channel === 'express'" class="badge badge--green-solid">
                当前通道
              </span>
            </header>
            <p class="delivery-card__desc">
              {{ EXPRESS_SCOPE_TEXT }}。鲜作蛋糕不会进入全国快递订单。
            </p>
            <p v-if="expressPromotion" class="delivery-card__promo">
              <AppIcon name="sparkles" :size="14" />
              <span>当前优惠：{{ expressPromotion.label }}（以结算页服务端试算为准）</span>
            </p>
            <ul class="delivery-features">
              <li v-for="feature in expressFeatures" :key="feature.title">
                <span class="delivery-features__icon delivery-features__icon--green">
                  <AppIcon :name="feature.icon" :size="18" />
                </span>
                <div>
                  <strong>{{ feature.title }}</strong>
                  <p>{{ feature.text }}</p>
                </div>
              </li>
            </ul>
            <button type="button" class="btn btn--green btn--block" @click="choose('express')">
              <span>{{ channelStore.channel === 'express' ? '在全国寄送里挑选' : '切换到全国寄送通道' }}</span>
              <AppIcon name="arrow-right" :size="17" />
            </button>
          </article>
        </div>

        <p class="delivery-demo">
          <AppIcon name="info" :size="15" />
          <span>演示环境：门店、配送片区、寄送省份、运费与优惠均来自服务端公共配置与实时试算；时段余量与总额以服务端返回为准；不接入真实地图、物流或支付。</span>
        </p>
      </div>
    </div>
  </section>
</template>

<style scoped>
.delivery-section {
  padding: 10px 0 78px;
}
.delivery-panel {
  position: relative;
  overflow: hidden;
  border-radius: 46px;
  padding: 38px 40px 26px;
  color: var(--color-text-on-dark);
  background:
    radial-gradient(circle at 88% 6%, rgba(222, 153, 84, 0.26), transparent 32%),
    linear-gradient(140deg, #5a341c 0%, #4d2c18 58%, #432513 100%);
  box-shadow: 0 36px 70px -42px rgba(62, 35, 19, 0.85);
}
.delivery-decor {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.delivery-decor__sun {
  position: absolute;
  right: 7%;
  top: 26px;
  width: 132px;
  height: 132px;
  border-radius: 50%;
  background: radial-gradient(circle at 36% 34%, rgba(246, 207, 157, 0.7), rgba(222, 153, 84, 0.16));
  opacity: 0.52;
}
.delivery-decor svg {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  width: 100%;
  height: 240px;
}
.delivery-head {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;
}
.delivery-head__copy {
  min-width: 0;
  max-width: 660px;
}
.eyebrow--light {
  color: var(--color-wheat-soft);
}
.eyebrow--light::before {
  background: var(--color-wheat);
}
.delivery-title {
  margin-top: 8px;
  font-family: var(--font-display);
  font-size: clamp(26px, 3.6vw, 40px);
  font-weight: 800;
  line-height: 1.3;
  color: #fff8ee;
  overflow-wrap: anywhere;
}
.delivery-sub {
  margin-top: 10px;
  font-size: 14.5px;
  line-height: 1.75;
  color: var(--color-text-on-dark-soft);
  overflow-wrap: anywhere;
}
.delivery-stamp {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  border-radius: 20px;
  border: 1.5px dashed rgba(242, 200, 148, 0.55);
  color: var(--color-wheat-soft);
  font-size: 12px;
  font-weight: 800;
  line-height: 1.45;
  letter-spacing: 0.08em;
  white-space: nowrap;
}
.delivery-cards {
  position: relative;
  z-index: 1;
  margin-top: 26px;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
}
.delivery-card {
  display: flex;
  flex-direction: column;
  padding: 22px 22px 20px;
  border-radius: 30px;
  background: var(--color-surface);
  color: var(--color-text);
  border: 1px solid rgba(255, 249, 241, 0.3);
  box-shadow: 0 22px 40px -28px rgba(25, 12, 5, 0.6);
  min-width: 0;
}
.delivery-card--express {
  background: #f5f2e6;
  border-color: rgba(95, 98, 56, 0.2);
}
.delivery-card__head {
  display: flex;
  align-items: flex-start;
  gap: 11px;
  flex-wrap: wrap;
}
.delivery-card__icon {
  width: 50px;
  height: 50px;
  display: grid;
  place-items: center;
  flex: none;
  border-radius: 18px;
  background: var(--color-wheat-pale);
  color: var(--color-cocoa);
}
.delivery-card__icon--green {
  background: var(--color-green-soft);
  color: var(--color-green-deep);
}
.delivery-card__heading {
  flex: 1;
  min-width: 150px;
}
.delivery-card__kicker {
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.08em;
  color: var(--color-cocoa);
}
.delivery-card__kicker--green {
  color: var(--color-green-deep);
}
.delivery-card__title {
  margin-top: 2px;
  font-family: var(--font-display);
  font-size: 22px;
  font-weight: 800;
  line-height: 1.35;
  color: var(--color-cocoa-ink);
  overflow-wrap: anywhere;
  text-wrap: balance;
}
.delivery-card__desc {
  margin-top: 12px;
  font-size: 14px;
  line-height: 1.7;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}
.delivery-card__promo {
  margin-top: 8px;
  display: flex;
  align-items: flex-start;
  gap: 5px;
  font-size: 12.5px;
  font-weight: 700;
  line-height: 1.6;
  color: var(--color-cocoa-700);
  overflow-wrap: anywhere;
}
.delivery-card__promo .app-icon {
  flex: none;
  margin-top: 2px;
  color: var(--color-wheat-strong);
}
.delivery-features {
  margin-top: 14px;
  display: flex;
  flex-direction: column;
  gap: 11px;
  flex: 1;
}
.delivery-features li {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}
.delivery-features__icon {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  flex: none;
  border-radius: 50%;
  background: var(--color-logo-bg);
  border: 1px solid var(--color-line);
  color: var(--color-cocoa);
}
.delivery-features__icon--green {
  color: var(--color-green-deep);
  background: #fbfaf4;
  border-color: rgba(95, 98, 56, 0.2);
}
.delivery-features strong {
  display: block;
  font-size: 14px;
  font-weight: 800;
  line-height: 1.45;
  color: var(--color-cocoa-ink);
}
.delivery-features p {
  margin-top: 1px;
  font-size: 12.5px;
  line-height: 1.65;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}
.delivery-card .btn {
  margin-top: 18px;
  min-height: 48px;
}
.delivery-demo {
  position: relative;
  z-index: 1;
  margin-top: 18px;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  gap: 6px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--color-text-on-dark-soft);
  text-align: center;
}
.delivery-demo .app-icon {
  flex: none;
  margin-top: 2px;
  color: var(--color-wheat-soft);
}

@media (max-width: 860px) {
  .delivery-panel {
    padding: 28px 20px 22px;
    border-radius: 34px;
  }
  .delivery-stamp {
    display: none;
  }
  .delivery-cards {
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
    margin-top: 20px;
  }
}
@media (max-width: 520px) {
  .delivery-section {
    padding-bottom: 54px;
  }
  .delivery-panel {
    padding: 24px 14px 18px;
    border-radius: 28px;
  }
  .delivery-card {
    padding: 18px 16px 16px;
    border-radius: 24px;
  }
  .delivery-card__title {
    font-size: 18px;
  }
  .delivery-card__heading {
    min-width: 0;
    flex: 1 1 140px;
  }
  .delivery-card__icon {
    width: 44px;
    height: 44px;
    border-radius: 15px;
  }
  .delivery-demo {
    text-align: left;
    justify-content: flex-start;
  }
}
</style>
