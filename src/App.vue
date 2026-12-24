<script setup lang="ts">
import { useRoute } from 'vue-router'
import AnnouncementBar from '@/components/layout/AnnouncementBar.vue'
import AppHeader from '@/components/layout/AppHeader.vue'
import AppFooter from '@/components/layout/AppFooter.vue'
import ResetDemoModal from '@/components/layout/ResetDemoModal.vue'
import CartDrawer from '@/components/cart/CartDrawer.vue'
import ToastHost from '@/components/ui/ToastHost.vue'
import { SHOW_DEV_TOOLS } from '@/config/runtime'

const route = useRoute()
</script>

<template>
  <a class="skip-link" href="#main-content">跳到主要内容</a>
  <AnnouncementBar />
  <AppHeader />

  <main id="main-content" tabindex="-1">
    <RouterView v-slot="{ Component }">
      <Transition name="page" mode="out-in">
        <component :is="Component" :key="route.path" />
      </Transition>
    </RouterView>
  </main>

  <AppFooter />
  <CartDrawer />
  <ResetDemoModal v-if="SHOW_DEV_TOOLS" />
  <ToastHost />
</template>
