import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { CHANNELS, DEFAULT_CHANNEL } from '@/config/commerce'
import { STORAGE_KEYS, readStorage, writeStorage } from '@/services/storage'
import type { Channel } from '@/types'

function isChannel(value: unknown): value is Channel {
  return value === 'local' || value === 'express'
}

/**
 * 当前销售通道：local（西安鲜作）/ express（全国寄送）。
 * 购物袋、商品列表、导航件数与结算资格都跟随当前通道切换，互不合并。
 */
export const useChannelStore = defineStore('channel', () => {
  const stored = readStorage<Channel>(STORAGE_KEYS.channel)
  const channel = ref<Channel>(isChannel(stored) ? stored : DEFAULT_CHANNEL)

  const config = computed(() => CHANNELS[channel.value])
  const isLocal = computed(() => channel.value === 'local')

  function persist(): void {
    writeStorage(STORAGE_KEYS.channel, channel.value)
  }

  function setChannel(next: Channel): void {
    if (!isChannel(next) || next === channel.value) return
    channel.value = next
    persist()
  }

  function resetChannel(): void {
    channel.value = DEFAULT_CHANNEL
    writeStorage(STORAGE_KEYS.channel, DEFAULT_CHANNEL)
  }

  return { channel, config, isLocal, setChannel, resetChannel }
})
