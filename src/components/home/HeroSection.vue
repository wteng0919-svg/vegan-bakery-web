<script setup lang="ts">
import { BRAND } from '@/config/brand'
import { BRAND_ASSETS } from '@/utils/assets'
import AppIcon from '@/components/ui/AppIcon.vue'

function onAnchorClick(event: MouseEvent, id: 'products' | 'story'): void {
  event.preventDefault()
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
</script>

<template>
  <section class="hero" aria-labelledby="hero-title">
    <div class="hero__decor" aria-hidden="true">
      <span class="hero__sun" />
      <span class="hero__arc" />
      <svg class="hero__field" viewBox="0 0 1440 180" preserveAspectRatio="none">
        <path
          d="M0 94C220 32 420 144 720 106s500-96 720-44v120H0Z"
          fill="#F7DFC2"
          opacity=".62"
        />
        <path
          d="M0 128c260-52 470 36 760 8 240-24 460-66 680-22v68H0Z"
          fill="#FCEEDC"
        />
      </svg>
    </div>

    <div class="container hero__inner">
      <div class="hero__copy">
        <p class="hero__eyebrow">
          <span class="hero__eyebrow-icon"><AppIcon name="leaf" :size="15" /></span>
          植物基手作烘焙 · {{ BRAND.city }}
        </p>

        <h1 id="hero-title" class="hero__title">{{ BRAND.name }}</h1>
        <p class="hero__slogan">{{ BRAND.slogan }}</p>

        <p class="hero__desc">
          用豆浆、坚果与当季果实，认真烤一份不含蛋奶的温柔。西安鲜作可预约自取或同城配送，也有适合常温寄送的日常好物。
        </p>

        <div class="hero__actions">
          <a href="#products" class="btn btn--wheat btn--lg" @click="onAnchorClick($event, 'products')">
            <span>挑选今日烘焙</span>
            <AppIcon name="arrow-right" :size="18" />
          </a>
          <a href="#story" class="btn btn--outline btn--lg" @click="onAnchorClick($event, 'story')">
            听品牌故事
          </a>
        </div>

        <ul class="hero__points" aria-label="品牌亮点">
          <li>
            <span class="hero__point-icon"><AppIcon name="leaf" :size="16" /></span>
            <div>
              <strong>纯素配方</strong>
              <small>不含蛋、奶与五辛</small>
            </div>
          </li>
          <li>
            <span class="hero__point-icon"><AppIcon name="store" :size="16" /></span>
            <div>
              <strong>西安鲜作</strong>
              <small>预约自取 · 同城配送</small>
            </div>
          </li>
          <li>
            <span class="hero__point-icon"><AppIcon name="truck" :size="16" /></span>
            <div>
              <strong>全国寄送</strong>
              <small>仅寄适合运输的常温好物</small>
            </div>
          </li>
        </ul>

        <p class="hero__demo">
          <AppIcon name="info" :size="14" />
          <span>{{ BRAND.demoNotice }}</span>
        </p>
      </div>

      <div class="hero__visual">
        <span class="hero__visual-sun" aria-hidden="true" />
        <span class="hero__visual-arc" aria-hidden="true" />

        <figure class="hero__logo-card">
          <img
            :src="BRAND_ASSETS.logoPrimary"
            :alt="`${BRAND.name} 品牌标志：太阳、麦田山丘、小屋、发芽植物与飞鸟，${BRAND.slogan}`"
            width="928"
            height="674"
            fetchpriority="high"
          />
          <figcaption class="sr-only">
            {{ BRAND.name }} · {{ BRAND.english }} · {{ BRAND.slogan }}
          </figcaption>
        </figure>

        <span class="hero__float hero__float--leaf">
          <span class="hero__float-icon"><AppIcon name="leaf" :size="18" /></span>
          <span>
            <strong>纯素 · 无蛋奶</strong>
            <small>Plant-based</small>
          </span>
        </span>
        <span class="hero__float hero__float--sun">
          <span class="hero__float-icon hero__float-icon--wheat"><AppIcon name="sun" :size="18" /></span>
          <span>
            <strong>小批量手作</strong>
            <small>预约制鲜作</small>
          </span>
        </span>
      </div>
    </div>
  </section>
</template>

<style scoped>
.hero {
  position: relative;
  overflow: hidden;
  padding: 34px 0 112px;
  background: linear-gradient(180deg, #fdf3e6 0%, #fdf1e1 48%, #fcecda 100%);
}
.hero__decor {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.hero__sun {
  position: absolute;
  top: 20px;
  right: 4%;
  width: 380px;
  height: 380px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(242, 200, 148, 0.72), rgba(242, 200, 148, 0) 68%);
}
.hero__arc {
  position: absolute;
  top: 74px;
  left: -150px;
  width: 420px;
  height: 420px;
  border-radius: 50%;
  border: 2px dashed rgba(222, 153, 84, 0.38);
}
.hero__field {
  position: absolute;
  left: 0;
  bottom: -2px;
  width: 100%;
  height: 160px;
}
.hero__inner {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: minmax(0, 1.02fr) minmax(0, 0.98fr);
  align-items: center;
  gap: 36px;
}
.hero__copy {
  min-width: 0;
  padding-top: 10px;
}
.hero__eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 5px 13px 5px 5px;
  border-radius: var(--radius-pill);
  background: rgba(255, 249, 241, 0.84);
  border: 1px solid var(--color-line);
  font-size: 13px;
  font-weight: 800;
  letter-spacing: 0.06em;
  color: var(--color-green-deep);
}
.hero__eyebrow-icon {
  width: 28px;
  height: 28px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: var(--color-green-soft);
  color: var(--color-green-deep);
}
.hero__title {
  margin-top: 18px;
  font-family: var(--font-display);
  font-size: clamp(46px, 6.6vw, 82px);
  font-weight: 800;
  line-height: 1.08;
  letter-spacing: 0.03em;
  color: var(--color-cocoa-700);
  white-space: nowrap;
}
.hero__slogan {
  position: relative;
  display: inline-block;
  margin-top: 12px;
  padding-bottom: 10px;
  font-family: var(--font-display);
  font-size: clamp(20px, 2.7vw, 29px);
  font-weight: 800;
  letter-spacing: 0.1em;
  line-height: 1.35;
  color: var(--color-green-deep);
  white-space: nowrap;
}
.hero__slogan::after {
  content: '';
  position: absolute;
  left: 0;
  right: 10%;
  bottom: 0;
  height: 7px;
  border-radius: 99px;
  background: linear-gradient(90deg, var(--color-wheat) 0%, var(--color-wheat-soft) 68%, transparent);
  opacity: 0.75;
}
.hero__desc {
  margin-top: 20px;
  max-width: 35em;
  font-size: 16px;
  line-height: 1.85;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}
.hero__actions {
  margin-top: 26px;
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}
.hero__points {
  margin-top: 28px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}
.hero__points li {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 9px 10px;
  border-radius: 16px;
  background: rgba(255, 249, 241, 0.66);
  border: 1px solid rgba(135, 82, 45, 0.12);
  min-width: 0;
}
.hero__point-icon {
  width: 32px;
  height: 32px;
  display: grid;
  place-items: center;
  flex: none;
  border-radius: 50%;
  background: var(--color-wheat-pale);
  color: var(--color-cocoa);
}
.hero__points strong {
  display: block;
  font-size: 13px;
  font-weight: 800;
  line-height: 1.35;
  color: var(--color-cocoa-ink);
}
.hero__points small {
  display: block;
  margin-top: 1px;
  font-size: 11.5px;
  line-height: 1.4;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}
.hero__demo {
  margin-top: 16px;
  display: inline-flex;
  align-items: flex-start;
  gap: 6px;
  font-size: 12px;
  line-height: 1.55;
  color: var(--color-text-soft);
}
.hero__demo .app-icon {
  margin-top: 2px;
  flex: none;
}

.hero__visual {
  position: relative;
  min-width: 0;
  padding: 10px 8px 16px;
}
.hero__visual-sun {
  position: absolute;
  top: -4px;
  right: 5%;
  width: 142px;
  height: 142px;
  border-radius: 50%;
  background: radial-gradient(circle at 36% 34%, #f8d5a6, #e7ab67);
  box-shadow: 0 20px 40px -22px rgba(198, 127, 56, 0.7);
  opacity: 0.92;
}
.hero__visual-arc {
  position: absolute;
  top: 24px;
  right: 8%;
  width: 280px;
  height: 280px;
  border-radius: 50%;
  border: 12px solid transparent;
  border-top-color: var(--color-wheat);
  border-right-color: rgba(222, 153, 84, 0.32);
  transform: rotate(14deg);
  opacity: 0.86;
}
.hero__logo-card {
  position: relative;
  z-index: 1;
  margin: 22px auto 0;
  max-width: 492px;
  padding: 14px 12px 8px;
  border-radius: 40px;
  background: var(--color-logo-bg);
  border: 1.5px solid rgba(135, 82, 45, 0.14);
  box-shadow:
    0 36px 64px -34px rgba(92, 52, 28, 0.5),
    inset 0 0 0 6px rgba(255, 249, 241, 0.55);
}
.hero__logo-card img {
  width: 100%;
  height: auto;
  border-radius: 26px;
}
.hero__float {
  position: absolute;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 7px 14px 7px 7px;
  border-radius: var(--radius-pill);
  background: var(--color-surface-strong);
  border: 1px solid var(--color-line);
  box-shadow: var(--shadow-md);
  white-space: nowrap;
}
.hero__float strong {
  display: block;
  font-size: 13px;
  font-weight: 800;
  line-height: 1.3;
  color: var(--color-cocoa-ink);
}
.hero__float small {
  display: block;
  font-size: 11px;
  line-height: 1.3;
  color: var(--color-text-soft);
}
.hero__float-icon {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  flex: none;
  border-radius: 50%;
  background: var(--color-green-soft);
  color: var(--color-green-deep);
}
.hero__float-icon--wheat {
  background: var(--color-wheat-pale);
  color: var(--color-cocoa);
}
.hero__float--leaf {
  left: -10px;
  bottom: 58px;
}
.hero__float--sun {
  right: -4px;
  top: 62px;
}

@media (max-width: 1080px) {
  .hero__inner {
    gap: 22px;
  }
  .hero__float--leaf {
    left: 0;
  }
  .hero__points {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .hero__points li:last-child {
    grid-column: 1 / -1;
  }
}

@media (max-width: 900px) {
  .hero {
    padding: 22px 0 92px;
  }
  .hero__inner {
    grid-template-columns: minmax(0, 1fr);
    gap: 22px;
  }
  .hero__copy {
    text-align: left;
  }
  .hero__visual {
    order: 2;
    max-width: 520px;
    width: 100%;
    margin: 0 auto;
  }
  .hero__logo-card {
    margin-top: 14px;
  }
  .hero__float--leaf {
    left: 2px;
    bottom: 42px;
  }
  .hero__float--sun {
    right: 2px;
    top: 44px;
  }
  .hero__points {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .hero__points li:last-child {
    grid-column: auto;
  }
}

@media (max-width: 720px) {
  .hero__float {
    display: none;
  }
  .hero__visual {
    padding: 4px 0 0;
  }
  .hero__visual-sun {
    width: 96px;
    height: 96px;
    top: 0;
    right: 4%;
  }
  .hero__visual-arc {
    width: 190px;
    height: 190px;
    border-width: 9px;
    top: 14px;
  }
  .hero__logo-card {
    border-radius: 30px;
    padding: 10px 8px 4px;
    margin-top: 10px;
  }
  .hero__logo-card img {
    border-radius: 22px;
  }
}

@media (max-width: 560px) {
  .hero {
    padding: 16px 0 86px;
  }
  .hero__title {
    font-size: clamp(44px, 13vw, 56px);
    margin-top: 14px;
  }
  .hero__slogan {
    font-size: 21px;
    letter-spacing: 0.08em;
  }
  .hero__desc {
    margin-top: 16px;
    font-size: 15px;
    line-height: 1.8;
  }
  .hero__actions {
    margin-top: 20px;
  }
  .hero__actions .btn {
    min-height: 50px;
    padding: 0 22px;
    font-size: 15px;
  }
  .hero__points {
    grid-template-columns: minmax(0, 1fr);
    gap: 8px;
    margin-top: 22px;
  }
  .hero__points li {
    padding: 8px 10px;
  }
  .hero__points li:last-child {
    grid-column: auto;
  }
  .hero__visual-sun {
    width: 74px;
    height: 74px;
  }
  .hero__visual-arc {
    width: 150px;
    height: 150px;
    border-width: 7px;
  }
}
</style>
