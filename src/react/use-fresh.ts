import { useEffect, useMemo, useState, type DependencyList } from 'react'

import { OmnError } from '../shared/omn-error'
import { resolveUseFreshOptions, type UseFreshOptions } from '../shared/use-fresh-options'

export type { UseFreshOptions } from '../shared/use-fresh-options'

/**
 * 类似 `useMemo` 的记忆化 Hook，但会在特定时机重新计算
 *
 * 默认行为与 `useMemo` 一致；通过配置项可启用定时重新计算，或在浏览器页面重新可见时重新计算。
 *
 * @template T 计算结果的类型
 * @param factory 计算结果值的工厂函数
 * @param deps 依赖项数组，任意一项变化时重新计算
 * @param options 可选的配置项
 * @returns 最近一次计算的结果值
 * @example
 * // 每秒重新计算一次当前时间
 * const now = useFresh(() => Date.now(), [], { interval: 1000 })
 *
 * // 页面重新可见或窗口重新获得焦点时，重新读取本地存储
 * const token = useFresh(() => localStorage.getItem('token'), [], { revalidateOnFocus: true })
 */
export function useFresh<T>(factory: () => T, deps: DependencyList, options?: UseFreshOptions): T {
  if (typeof factory !== 'function') {
    throw new OmnError(useFresh.name, '输入参数 "factory" 仅支持函数类型。')
  } else if (!Array.isArray(deps)) {
    throw new OmnError(useFresh.name, '输入参数 "deps" 仅支持数组类型。')
  }

  const { interval, revalidateOnFocus } = resolveUseFreshOptions(options)

  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (interval <= 0) {
      return
    }

    const timer = setInterval(() => {
      setVersion(value => value + 1)
    }, interval)

    return () => {
      clearInterval(timer)
    }
  }, [interval])

  useEffect(() => {
    if (!revalidateOnFocus) {
      return
    }

    const revalidate = () => {
      setVersion(value => value + 1)
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        revalidate()
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('focus', revalidate)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('focus', revalidate)
    }
  }, [revalidateOnFocus])

  return useMemo(factory, [...deps, version])
}
