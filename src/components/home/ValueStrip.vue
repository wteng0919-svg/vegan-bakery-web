<script setup lang="ts">
import { BRAND, BRAND_VALUES } from '@/config/brand'
import AppIcon from '@/components/ui/AppIcon.vue'
</script>

<template>
  <section class="value-strip-section" aria-labelledby="values-title">
    <div class="container">
      <div class="value-strip">
        <div class="value-strip__head">
          <div>
            <p class="eyebrow">品牌价值</p>
            <h2 id="values-title" class="value-strip__title">认真做植物烘焙的四件小事</h2>
          </div>
          <p class="value-strip__note">{{ BRAND.name }} · {{ BRAND.slogan }}</p>
        </div>

        <ul class="value-strip__list">
          <li
            v-for="item in BRAND_VALUES"
            :key="item.id"
            class="value-item"
            :class="`value-item--${item.id}`"
          >
            <span class="value-item__icon" aria-hidden="true">
              <AppIcon :name="item.icon" :size="28" :stroke-width="1.7" />
            </span>
            <div class="value-item__body">
              <div class="value-item__head">
                <h3 class="value-item__title">{{ item.title }}</h3>
                <span class="value-item__en">{{ item.subtitle }}</span>
              </div>
              <p class="value-item__desc">{{ item.description }}</p>
            </div>
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>

<style scoped>
.value-strip-section {
  position: relative;
  z-index: 3;
  margin-top: -58px;
}
.value-strip {
  background: var(--color-surface);
  border-radius: 38px;
  border: 1px solid rgba(135, 82, 45, 0.12);
  box-shadow: 0 34px 64px -38px rgba(92, 52, 28, 0.55);
  padding: 26px 30px 28px;
}
.value-strip__head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px 24px;
  flex-wrap: wrap;
  padding-bottom: 18px;
  border-bottom: 1px dashed var(--color-line);
}
.value-strip__title {
  margin-top: 6px;
  font-family: var(--font-display);
  font-size: clamp(20px, 2.3vw, 26px);
  font-weight: 800;
  line-height: 1.35;
  color: var(--color-cocoa-ink);
}
.value-strip__note {
  font-size: 12.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--color-text-soft);
  white-space: nowrap;
}
.value-strip__list {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  padding-top: 20px;
}
.value-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 4px 20px;
  border-left: 1px dashed var(--color-line);
  min-width: 0;
}
.value-item:first-child {
  border-left: 0;
  padding-left: 2px;
}
.value-item:last-child {
  padding-right: 2px;
}
.value-item__icon {
  width: 56px;
  height: 56px;
  display: grid;
  place-items: center;
  flex: none;
  border-radius: 50%;
  background: var(--color-wheat-pale);
  color: var(--color-cocoa);
  border: 1px solid rgba(135, 82, 45, 0.12);
}
.value-item--vegan .value-item__icon,
.value-item--eco .value-item__icon {
  background: var(--color-green-soft);
  color: var(--color-green-deep);
}
.value-item--warm .value-item__icon {
  background: #f8e3d7;
  color: #9a4b34;
}
.value-item__body {
  min-width: 0;
}
.value-item__head {
  display: flex;
  flex-direction: column;
  gap: 1px;
}
.value-item__title {
  font-family: var(--font-display);
  font-size: 18px;
  font-weight: 800;
  line-height: 1.35;
  color: var(--color-cocoa-ink);
}
.value-item__en {
  font-family: var(--font-latin);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--color-text-soft);
}
.value-item__desc {
  margin-top: 6px;
  font-size: 13px;
  line-height: 1.7;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}

@media (max-width: 1020px) {
  .value-strip__list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 18px 0;
  }
  .value-item:nth-child(3) {
    border-left: 0;
    padding-left: 2px;
  }
  .value-item__desc {
    font-size: 13.5px;
  }
}

@media (max-width: 620px) {
  .value-strip-section {
    margin-top: -48px;
  }
  .value-strip {
    border-radius: 28px;
    padding: 20px 16px 16px;
  }
  .value-strip__head {
    padding: 0 4px 14px;
  }
  .value-strip__note {
    display: none;
  }
  .value-strip__list {
    padding-top: 14px;
    gap: 8px;
  }
  .value-item {
    flex-direction: column;
    gap: 9px;
    padding: 12px 10px;
    border-left: 0 !important;
    border-radius: 18px;
    background: rgba(253, 243, 230, 0.62);
  }
  .value-item:first-child,
  .value-item:nth-child(3) {
    padding-left: 10px;
  }
  .value-item__icon {
    width: 46px;
    height: 46px;
  }
  .value-item__icon :deep(.app-icon) {
    width: 24px;
    height: 24px;
  }
  .value-item__title {
    font-size: 16.5px;
  }
  .value-item__desc {
    font-size: 12.5px;
    line-height: 1.65;
  }
}
</style>
