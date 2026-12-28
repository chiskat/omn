import { computed, onMounted, onUnmounted, ref, type ComputedRef } from 'vue'

import { OmnError } from '../shared/omn-error'
import { resolveUseFreshOptions, type UseFreshOptions } from '../shared/use-fresh-options'

export type { UseFreshOptions } from '../shared/use-fresh-options'

/**
 * 类似 `computed` 的记忆化 Hook，但会在特定时机重新计算
 *
 * 默认行为与 `computed` 一致，会自动追踪 `getter` 中使用的响应式依赖；通过配置项可启用定时重新计算，或在浏览器页面重新可见时重新计算。
 *
 * @template T 计算结果的类型
 * @param getter 计算结果值的函数
 * @param options 可选的配置项
 * @returns 计算结果的只读 `ComputedRef`
 * @example
 * // 每秒重新计算一次当前时间
 * const now = useFresh(() => Date.now(), { interval: 1000 })
 *
 * // 页面重新可见或窗口重新获得焦点时，重新读取本地存储
 * const token = useFresh(() => localStorage.getItem('token'), { revalidateOnFocus: true })
 */
export function useFresh<T>(getter: () => T, options?: UseFreshOptions): ComputedRef<T> {
  if (typeof getter !== 'function') {
    throw new OmnError(useFresh.name, '输入参数 "getter" 仅支持函数类型。')
  }

  const { interval, revalidateOnFocus } = resolveUseFreshOptions(options)

  const version = ref(0)

  const freshValue = computed(() => {
    void version.value
    return getter()
  })

  let timer: ReturnType<typeof setInterval> | undefined

  const revalidate = () => {
    version.value += 1
  }

  const handleVisibilityChange = () => {
    if (document.visibilityState === 'visible') {
      revalidate()
    }
  }

  onMounted(() => {
    if (interval > 0) {
      timer = setInterval(revalidate, interval)
    }

    if (revalidateOnFocus) {
      document.addEventListener('visibilitychange', handleVisibilityChange)
      window.addEventListener('focus', revalidate)
    }
  })

  onUnmounted(() => {
    if (timer !== undefined) {
      clearInterval(timer)
      timer = undefined
    }

    document.removeEventListener('visibilitychange', handleVisibilityChange)
    window.removeEventListener('focus', revalidate)
  })

  return freshValue
}
