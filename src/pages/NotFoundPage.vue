<script setup lang="ts">
import NotFoundState from '@/components/ui/NotFoundState.vue'
</script>

<template>
  <div class="page-shell not-found-page">
    <div class="container">
      <NotFoundState
        eyebrow="404 · 迷路了"
        title="这座小岛上没有这条小路"
        description="页面可能已经搬走，或者链接写错了。回到首页，看看今天出炉的植物烘焙吧。"
        primary-to="/"
        primary-label="回到首页"
        secondary-to="/orders"
        secondary-label="查看我的订单"
      />
    </div>
  </div>
</template>

<style scoped>
.not-found-page {
  display: flex;
  align-items: center;
}
</style>
