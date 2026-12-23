<script setup lang="ts">
import { BRAND, STORY } from '@/config/brand'
import { BRAND_ASSETS, ILLUSTRATIONS } from '@/utils/assets'
import AppIcon from '@/components/ui/AppIcon.vue'
</script>

<template>
  <section id="story" class="story-section" aria-labelledby="story-title">
    <div class="container story-grid">
      <div class="story-visual">
        <span class="story-visual__sun" aria-hidden="true" />
        <img
          class="story-visual__app"
          :src="BRAND_ASSETS.appIcon"
          :alt="`${BRAND.name} 应用图标`"
          width="394"
          height="384"
          loading="lazy"
        />
        <div class="story-visual__frame">
          <img
            :src="ILLUSTRATIONS.ingredients"
            :alt="`${BRAND.name} 植物原料插画：莓果、可可、香蕉、燕麦与麦穗（演示占位）`"
            width="800"
            height="560"
            loading="lazy"
          />
        </div>
        <div class="story-visual__card">
          <span class="story-visual__card-icon"><AppIcon name="leaf" :size="20" /></span>
          <div>
            <p class="story-visual__quote">{{ BRAND.slogan }}</p>
            <p class="story-visual__sub">{{ BRAND.name }} · {{ BRAND.english }}</p>
          </div>
        </div>
      </div>

      <div class="story-copy">
        <p class="eyebrow">{{ STORY.eyebrow }}</p>
        <h2 id="story-title" class="section-title story-title">
          <span v-for="line in STORY.titleLines" :key="line" class="story-title__line">{{ line }}</span>
        </h2>
        <p v-for="(paragraph, index) in STORY.paragraphs" :key="index" class="story-copy__p">
          {{ paragraph }}
        </p>

        <blockquote class="story-quote">
          <span class="story-quote__mark" aria-hidden="true">“</span>
          <p>{{ STORY.quote }}</p>
        </blockquote>

        <dl class="story-facts">
          <div v-for="note in STORY.notes" :key="note.label" class="story-facts__item">
            <dt>{{ note.label }}</dt>
            <dd>{{ note.value }}</dd>
          </div>
        </dl>
      </div>
    </div>
  </section>
</template>

<style scoped>
#story {
  scroll-margin-top: 92px;
}
.story-section {
  padding: 14px 0 88px;
}
@media (max-width: 960px) {
  #story {
    scroll-margin-top: 128px;
  }
}
.story-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.02fr) minmax(0, 0.98fr);
  align-items: center;
  gap: 54px;
}
.story-visual {
  position: relative;
  min-width: 0;
  padding-bottom: 30px;
}
.story-visual__sun {
  position: absolute;
  top: -18px;
  right: -22px;
  width: 128px;
  height: 128px;
  border-radius: 50%;
  background: radial-gradient(circle at 36% 34%, #f7d2a2, #e9af6e);
  opacity: 0.8;
}
.story-visual__app {
  position: absolute;
  z-index: 2;
  top: 38px;
  left: -16px;
  width: 88px;
  height: auto;
  border-radius: 22px;
  box-shadow: 0 16px 30px -18px rgba(92, 52, 28, 0.6);
}
.story-visual__frame {
  position: relative;
  z-index: 1;
  overflow: hidden;
  border-radius: 250px 250px 40px 40px;
  border: 8px solid var(--color-surface);
  background: var(--color-logo-bg);
  box-shadow: 0 34px 60px -36px rgba(92, 52, 28, 0.55);
}
.story-visual__frame img {
  width: 100%;
  height: auto;
  aspect-ratio: 800 / 560;
  object-fit: cover;
}
.story-visual__card {
  position: absolute;
  z-index: 2;
  left: 20px;
  right: 20px;
  bottom: 0;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 13px 16px;
  border-radius: 22px;
  background: var(--color-surface-strong);
  border: 1px solid var(--color-line);
  box-shadow: var(--shadow-md);
  max-width: 360px;
}
.story-visual__card-icon {
  width: 44px;
  height: 44px;
  display: grid;
  place-items: center;
  flex: none;
  border-radius: 50%;
  background: var(--color-green-soft);
  color: var(--color-green-deep);
}
.story-visual__quote {
  font-family: var(--font-display);
  font-size: 17px;
  font-weight: 800;
  letter-spacing: 0.06em;
  color: var(--color-cocoa-700);
  line-height: 1.4;
}
.story-visual__sub {
  margin-top: 2px;
  font-size: 12px;
  color: var(--color-text-soft);
  line-height: 1.4;
}
.story-copy {
  min-width: 0;
}
.story-title__line {
  display: inline-block;
  white-space: nowrap;
}
.story-copy__p {
  margin-top: 16px;
  font-size: 15px;
  line-height: 1.9;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}
.story-quote {
  position: relative;
  margin-top: 24px;
  padding: 16px 20px 16px 48px;
  border-radius: 22px;
  background: linear-gradient(120deg, var(--color-wheat-pale), var(--color-logo-bg));
  border: 1px solid var(--color-line);
}
.story-quote__mark {
  position: absolute;
  left: 16px;
  top: 2px;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 54px;
  line-height: 1;
  color: var(--color-wheat-strong);
  opacity: 0.85;
}
.story-quote p {
  font-family: var(--font-display);
  font-size: 20px;
  font-weight: 800;
  letter-spacing: 0.08em;
  line-height: 1.5;
  color: var(--color-cocoa-700);
  overflow-wrap: anywhere;
}
.story-facts {
  margin: 22px 0 0;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.story-facts__item {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 12px;
  border-radius: var(--radius-pill);
  background: rgba(255, 249, 241, 0.75);
  border: 1px solid var(--color-line);
  font-size: 12.5px;
  line-height: 1.5;
}
.story-facts__item dt {
  color: var(--color-text-soft);
  font-weight: 600;
}
.story-facts__item dd {
  margin: 0;
  color: var(--color-cocoa-700);
  font-weight: 800;
}

@media (max-width: 900px) {
  .story-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 42px;
  }
  .story-visual {
    max-width: 540px;
    width: 100%;
    margin: 0 auto;
  }
  .story-visual__sun {
    right: -8px;
    width: 96px;
    height: 96px;
  }
  .story-visual__app {
    width: 76px;
    top: 22px;
    left: -4px;
    border-radius: 18px;
  }
}
@media (max-width: 560px) {
  .story-section {
    padding-bottom: 58px;
  }
  .story-grid {
    gap: 34px;
  }
  .story-visual__frame {
    border-width: 6px;
    border-radius: 170px 170px 28px 28px;
  }
  .story-visual__card {
    left: 8px;
    right: 8px;
    padding: 11px 12px;
    border-radius: 18px;
  }
  .story-visual__quote {
    font-size: 15px;
    letter-spacing: 0.04em;
  }
  .story-quote {
    padding: 14px 14px 14px 42px;
  }
  .story-quote p {
    font-size: 18px;
    letter-spacing: 0.05em;
  }
  .story-copy__p {
    font-size: 14.5px;
    line-height: 1.85;
  }
}
</style>
