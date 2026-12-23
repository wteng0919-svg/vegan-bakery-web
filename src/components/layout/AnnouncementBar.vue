<script setup lang="ts">
import AppIcon from '@/components/ui/AppIcon.vue'
import { ANNOUNCEMENT, BRAND } from '@/config/brand'
</script>

<template>
  <aside class="announce" :aria-label="`${BRAND.name} 品牌公告`">
    <div class="container announce__inner">
      <span class="announce__tag">
        <AppIcon name="sun" :size="13" :stroke-width="2" />
        {{ ANNOUNCEMENT.tag }}
      </span>
      <p class="announce__text">{{ ANNOUNCEMENT.text }}</p>
      <span class="announce__sep" aria-hidden="true" />
      <p class="announce__note">{{ ANNOUNCEMENT.note }}</p>
    </div>
  </aside>
</template>

<style scoped>
.announce {
  background:
    radial-gradient(circle at 12% 0%, rgba(222, 153, 84, 0.35), transparent 42%),
    linear-gradient(90deg, #5a341c, #6b3f22 55%, #5a341c);
  color: var(--color-text-on-dark);
}
.announce__inner {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 4px 10px;
  min-height: 36px;
  padding: 6px 0;
  font-size: 12.5px;
  line-height: 1.5;
}
.announce__tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 9px;
  border-radius: var(--radius-pill);
  background: var(--color-wheat);
  color: var(--color-cocoa-ink);
  font-size: 11.5px;
  font-weight: 800;
  letter-spacing: 0.04em;
  white-space: nowrap;
}
.announce__text {
  font-weight: 700;
  letter-spacing: 0.02em;
  color: #fff8ee;
}
.announce__sep {
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: rgba(255, 248, 238, 0.5);
}
.announce__note {
  color: var(--color-text-on-dark-soft);
  font-size: 12px;
}
@media (max-width: 760px) {
  .announce__inner {
    padding: 7px 0;
    gap: 3px 8px;
    font-size: 12px;
  }
  .announce__sep {
    display: none;
  }
  .announce__note {
    flex-basis: 100%;
    text-align: center;
    font-size: 11px;
    opacity: 0.92;
  }
}
</style>
