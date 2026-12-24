<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { demoService, getErrorMessage } from '@/services'
import { useCartStore } from '@/stores/cart'
import { useCheckoutStore } from '@/stores/checkout'
import { useUiStore } from '@/stores/ui'
import AppModal from '@/components/ui/AppModal.vue'

const route = useRoute()
const router = useRouter()
const ui = useUiStore()
const cartStore = useCartStore()
const checkoutStore = useCheckoutStore()

const resetting = ref(false)

async function confirmReset(): Promise<void> {
  if (resetting.value) return
  resetting.value = true
  try {
    await demoService.resetAll()
    cartStore.resetAll()
    checkoutStore.resetAll()
    ui.closeResetDialog()
    ui.notify({ message: '本机购物袋与结算草稿已清理', tone: 'success' })
    if (route.path !== '/') {
      await router.push('/')
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  } catch (error) {
    ui.notify({ message: getErrorMessage(error, '清理失败，请稍后再试'), tone: 'error' })
  } finally {
    resetting.value = false
  }
}
</script>

<template>
  <AppModal
    :open="ui.resetDialogOpen"
    title="清理本机购物袋与草稿？"
    description="将清空本机保存的两个通道购物袋与结算草稿；不会清除访客身份令牌，也不会删除服务端订单。商品目录与当前通道保持不变。"
    confirm-label="确认清理"
    cancel-label="暂不清理"
    loading-label="正在清理…"
    tone="danger"
    icon="refresh"
    :loading="resetting"
    @confirm="confirmReset"
    @cancel="ui.closeResetDialog()"
  >
    <ul class="reset-list">
      <li>两个通道的购物袋都会清空</li>
      <li>两个通道的结算草稿都会清空</li>
      <li>访客令牌与服务端订单保持不变</li>
    </ul>
  </AppModal>
</template>

<style scoped>
.reset-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px 14px;
  border-radius: 16px;
  background: var(--color-logo-bg);
  border: 1px solid var(--color-line);
  font-size: 13.5px;
  line-height: 1.6;
  color: var(--color-text-soft);
}
.reset-list li {
  position: relative;
  padding-left: 16px;
}
.reset-list li::before {
  content: '';
  position: absolute;
  left: 2px;
  top: 0.68em;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--color-wheat-strong);
}
</style>
