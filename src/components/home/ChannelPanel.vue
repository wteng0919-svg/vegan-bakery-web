<script setup lang="ts">
import { computed } from 'vue'
import { EXPRESS_SCOPE_TEXT } from '@/config/commerce'
import { useChannelStore } from '@/stores/channel'
import AppIcon from '@/components/ui/AppIcon.vue'

const channelStore = useChannelStore()

const hint = computed(() =>
  channelStore.channel === 'express'
    ? `${EXPRESS_SCOPE_TEXT}；鲜作蛋糕不会出现在这里。`
    : '鲜作商品按预约时段准备，可到店自取或选择西安同城配送。',
)
</script>

<template>
  <section
    class="channel-panel"
    :class="`channel-panel--${channelStore.channel}`"
    aria-live="polite"
    :aria-label="`当前通道：${channelStore.config.eyebrow}`"
  >
    <div class="channel-panel__art" aria-hidden="true">
      <span class="channel-panel__sun" />
      <svg viewBox="0 0 360 120" preserveAspectRatio="none">
        <path d="M0 84c66-28 118 10 180 6 64-4 112-34 180-18v48H0Z" fill="currentColor" opacity=".22" />
        <path d="M0 102c80-20 150 6 220 2 54-4 96-14 140-10v26H0Z" fill="currentColor" opacity=".32" />
      </svg>
    </div>

    <div class="channel-panel__lead">
      <span class="channel-panel__medallion">
        <AppIcon :name="channelStore.config.icon" :size="27" />
      </span>
      <div class="channel-panel__copy">
        <p class="channel-panel__eyebrow">当前通道</p>
        <h3 class="channel-panel__title">{{ channelStore.config.eyebrow }}</h3>
        <p class="channel-panel__desc">{{ channelStore.config.description }}</p>
      </div>
    </div>

    <div class="channel-panel__side">
      <ul class="channel-panel__tags">
        <li
          v-for="tag in channelStore.config.tags"
          :key="tag"
          class="badge"
          :class="channelStore.channel === 'express' ? 'badge--green' : 'badge--wheat-soft'"
        >
          {{ tag }}
        </li>
      </ul>
      <p class="channel-panel__hint">
        <AppIcon name="info" :size="15" />
        <span>{{ hint }}</span>
      </p>
    </div>
  </section>
</template>

<style scoped>
.channel-panel {
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px 28px;
  flex-wrap: wrap;
  padding: 20px 24px;
  border-radius: 28px;
  border: 1px solid rgba(135, 82, 45, 0.14);
  background: linear-gradient(118deg, #fbe5cc 0%, #fff8ef 55%, #f7e6cf 100%);
  color: var(--color-cocoa-700);
}
.channel-panel--express {
  background: linear-gradient(118deg, #e7e6d1 0%, #faf8ef 55%, #e3e4cc 100%);
  border-color: rgba(95, 98, 56, 0.22);
  color: var(--color-green-deep);
}
.channel-panel__art {
  position: absolute;
  right: 0;
  bottom: 0;
  width: 360px;
  max-width: 46%;
  height: 100%;
  pointer-events: none;
  color: var(--color-wheat);
  opacity: 0.7;
}
.channel-panel--express .channel-panel__art {
  color: var(--color-green);
}
.channel-panel__art svg {
  position: absolute;
  left: 0;
  bottom: -2px;
  width: 100%;
  height: 100%;
}
.channel-panel__sun {
  position: absolute;
  right: 34px;
  top: 8px;
  width: 62px;
  height: 62px;
  border-radius: 50%;
  background: rgba(222, 153, 84, 0.4);
}
.channel-panel--express .channel-panel__sun {
  background: rgba(233, 200, 140, 0.55);
}
.channel-panel__lead {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
  flex: 1 1 420px;
}
.channel-panel__medallion {
  width: 58px;
  height: 58px;
  display: grid;
  place-items: center;
  flex: none;
  border-radius: 50%;
  background: var(--color-surface-strong);
  color: var(--color-cocoa);
  border: 1px solid rgba(135, 82, 45, 0.14);
  box-shadow: var(--shadow-sm);
}
.channel-panel--express .channel-panel__medallion {
  color: var(--color-green-deep);
}
.channel-panel__copy {
  min-width: 0;
}
.channel-panel__eyebrow {
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.14em;
  color: var(--color-text-soft);
}
.channel-panel__title {
  margin-top: 2px;
  font-family: var(--font-display);
  font-size: 22px;
  font-weight: 800;
  line-height: 1.35;
  color: var(--color-cocoa-ink);
}
.channel-panel__desc {
  margin-top: 4px;
  font-size: 13.5px;
  line-height: 1.7;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}
.channel-panel__side {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
  max-width: 380px;
}
.channel-panel__tags {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 6px;
}
.channel-panel__hint {
  display: flex;
  align-items: flex-start;
  gap: 5px;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--color-text-soft);
  text-align: right;
  overflow-wrap: anywhere;
}
.channel-panel__hint .app-icon {
  flex: none;
  margin-top: 2px;
  color: var(--color-cocoa);
}
.channel-panel--express .channel-panel__hint .app-icon {
  color: var(--color-green-deep);
}

@media (max-width: 900px) {
  .channel-panel {
    padding: 18px;
    align-items: flex-start;
  }
  .channel-panel__art {
    display: none;
  }
  .channel-panel__side {
    align-items: flex-start;
    max-width: none;
    padding-left: 72px;
  }
  .channel-panel__tags {
    justify-content: flex-start;
  }
  .channel-panel__hint {
    text-align: left;
  }
}
@media (max-width: 520px) {
  .channel-panel {
    border-radius: 24px;
    padding: 16px 14px;
  }
  .channel-panel__medallion {
    width: 48px;
    height: 48px;
  }
  .channel-panel__medallion :deep(.app-icon) {
    width: 23px;
    height: 23px;
  }
  .channel-panel__title {
    font-size: 19px;
  }
  .channel-panel__side {
    padding-left: 0;
    width: 100%;
  }
}
</style>
