'use client'

import { noop } from 'lodash-es'
import { useSyncExternalStore } from 'react'

const subscribe = () => noop
const getSnapshot = () => true
const getServerSnapshot = () => false

/**
 * 返回当前组件是否已在浏览器中挂载
 *
 * @returns 当前组件是否已挂载
 * @example
 * const isMounted = useMounted()
 * return isMounted ? <ClientOnlyComponent /> : null
 */
export function useMounted(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
