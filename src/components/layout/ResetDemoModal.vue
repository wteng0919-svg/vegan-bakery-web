<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { demoService, getErrorMessage } from '@/services'
import { useCartStore } from '@/stores/cart'
import { useChannelStore } from '@/stores/channel'
import { useCheckoutStore } from '@/stores/checkout'
import { useUiStore } from '@/stores/ui'
import AppModal from '@/components/ui/AppModal.vue'

const route = useRoute()
const router = useRouter()
const ui = useUiStore()
const cartStore = useCartStore()
const channelStore = useChannelStore()
const checkoutStore = useCheckoutStore()

const resetting = ref(false)

async function confirmReset(): Promise<void> {
  if (resetting.value) return
  resetting.value = true
  try {
    await demoService.resetAll()
    cartStore.resetAll()
    checkoutStore.resetAll()
    channelStore.resetChannel()
    ui.closeResetDialog()
    ui.notify({ message: '演示数据已重置，已恢复预置演示订单', tone: 'success' })
    if (route.path !== '/') {
      await router.push('/')
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  } catch (error) {
    ui.notify({ message: getErrorMessage(error, '重置失败，请稍后再试'), tone: 'error' })
  } finally {
    resetting.value = false
  }
}
</script>

<template>
  <AppModal
    :open="ui.resetDialogOpen"
    title="重置演示数据？"
    description="将清空本机保存的购物袋、当前通道、结算草稿与全部模拟订单（包括你创建的订单），并恢复预置的演示订单。商品目录不会改变。"
    confirm-label="确认重置"
    cancel-label="暂不重置"
    loading-label="正在重置…"
    tone="danger"
    icon="refresh"
    :loading="resetting"
    @confirm="confirmReset"
    @cancel="ui.closeResetDialog()"
  >
    <ul class="reset-list">
      <li>当前通道将回到「西安鲜作」</li>
      <li>两个通道的购物袋与结算草稿都会清空</li>
      <li>订单恢复为 4 笔预置演示订单</li>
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
