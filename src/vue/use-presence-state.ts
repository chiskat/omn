import { computed, onUnmounted, ref, unref, watch, type ComputedRef, type MaybeRef } from 'vue'

import { OmnError } from '../shared/omn-error'
import { resolveUsePresenceStateOptions, type UsePresenceStateOptions } from '../shared/use-presence-state-options'

export type { UsePresenceStateOptions } from '../shared/use-presence-state-options'

/** `usePresenceState` 的状态来源，支持布尔值、布尔 `Ref` 或返回布尔值的函数 */
export type PresenceStateSource = MaybeRef<boolean> | (() => boolean)

/** `usePresenceState` 的返回值 */
export interface UsePresenceStateReturn {
  /** 组件状态：是否应挂载 DOM */
  state: ComputedRef<boolean>

  /** 过渡状态：是否应应用可见样式，用于触发进入/退出过渡 */
  transitionState: ComputedRef<boolean>
}

function resolveSourceValue(source: PresenceStateSource): boolean {
  const value = typeof source === 'function' ? source() : unref(source)

  if (typeof value !== 'boolean') {
    throw new OmnError('usePresenceState', '输入参数 "source" 仅支持布尔值、布尔 Ref 或返回布尔值的函数。')
  }

  return value
}

/**
 * 监听一个布尔状态来源，返回拆分为 “组件状态” 与 “过渡状态” 的两个状态，以实现控制组件的渐入/渐出效果
 *
 * 状态来源变化时：
 * - 变为 `true` 时，“组件状态” 会立即设为 `true` 使组件挂载，“过渡状态” 会通过 `requestAnimationFrame` 在动画帧内设为 `true`，使得渐入过渡得以生效；
 * - 变为 `false` 时，“组件状态” 会等待给定的延迟毫秒数后设为 `false`，确保渐出过渡播放完毕，“过渡状态” 会立即设为 `false`。
 *
 * 在 Vue 中通常可直接使用内置组件 `<Transition>` 或 `<TransitionGroup>` 实现过渡动效，无需使用此函数；此函数适用于需要手动控制过渡状态或在不支持 `<Transition>` 的场景下使用。
 *
 * @param source 状态来源，支持布尔值、布尔 `Ref` 或返回布尔值的函数
 * @param options 可选的配置项
 * @returns 包含 `state` 与 `transitionState` 的对象
 * @example
 * ```vue
 * <script setup lang="ts">
 * import { ref } from 'vue'
 * import { usePresenceState } from 'omn/vue'
 *
 * const visible = ref(false)
 * const { state, transitionState } = usePresenceState(visible, { delay: 300 })
 * </script>
 *
 * <template>
 *   <button @click="visible = !visible">切换</button>
 *   <div v-if="state" :style="{ opacity: transitionState ? 1 : 0, transition: 'opacity 300ms' }">
 *     内容
 *   </div>
 * </template>
 * ```
 */
export function usePresenceState(
  source: PresenceStateSource,
  options?: UsePresenceStateOptions
): UsePresenceStateReturn {
  const { delay, customRaf } = resolveUsePresenceStateOptions(options)
  const initialValue = resolveSourceValue(source)

  const state = ref(initialValue)
  const transitionState = ref(initialValue)

  let cancelFrame: (() => void) | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let unmounted = false

  const clearFrame = () => {
    if (cancelFrame !== undefined) {
      cancelFrame()
      cancelFrame = undefined
    }
  }

  const clearTimer = () => {
    if (timer !== undefined) {
      clearTimeout(timer)
      timer = undefined
    }
  }

  const showTransition = () => {
    if (cancelFrame !== undefined) {
      return
    }

    let settled = false

    const cancel = customRaf(() => {
      settled = true
      cancelFrame = undefined
      transitionState.value = true
    })

    if (typeof cancel !== 'function') {
      throw new OmnError('usePresenceState', '配置项 "customRaf" 必须返回取消函数。')
    }

    if (!settled) {
      cancelFrame = cancel
    }
  }

  const handleChange = (nextState: boolean) => {
    if (unmounted) {
      return
    }

    if (nextState === state.value) {
      if (nextState && !transitionState.value) {
        clearTimer()
        showTransition()
      }

      return
    }

    if (nextState) {
      clearTimer()
      state.value = true

      if (!transitionState.value) {
        showTransition()
      }

      return
    }

    clearFrame()

    if (timer !== undefined) {
      return
    }

    if (!transitionState.value) {
      state.value = false
      return
    }

    transitionState.value = false

    if (delay <= 0) {
      state.value = false
      return
    }

    timer = setTimeout(() => {
      timer = undefined
      state.value = false
    }, delay)
  }

  watch(
    () => resolveSourceValue(source),
    nextState => {
      handleChange(nextState)
    },
    { flush: 'sync' }
  )

  onUnmounted(() => {
    unmounted = true
    clearFrame()
    clearTimer()
  })

  return {
    state: computed(() => state.value),
    transitionState: computed(() => transitionState.value),
  }
}
