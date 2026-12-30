import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'

import { OmnError } from '../shared/omn-error'
import { resolveUsePresenceStateOptions, type UsePresenceStateOptions } from '../shared/use-presence-state-options'

export type { UsePresenceStateOptions } from '../shared/use-presence-state-options'

/**
 * 类似于 `boolean` 类型的 `useState`，但将返回的状态拆分为 “挂载状态” 与 “过渡状态”，以实现控制组件的渐入/渐出效果
 *
 * 设置状态时：
 * - 设为 `true` 时，“挂载状态” 会立即设为 `true` 使组件挂载，“过渡状态” 会通过 `requestAnimationFrame` 在动画帧内设为 `true`，使得渐入过渡得以生效；
 * - 设为 `false` 时，“挂载状态” 会等待给定的延迟毫秒数后设为 `false`，确保渐出过渡播放完毕，“过渡状态” 会立即设为 `false`。
 *
 * @param initialState 初始状态
 * @param options 可选的配置项
 * @returns 三元组 `[state, setState, transitionState]`，其中 `state` 表示 “挂载状态”，`transitionState` 表示 “过渡状态”
 * @example
 * ```tsx
 * const [state, setState, transitionState] = usePresenceState(false, { delay: 300 })
 *
 * return (
 *   <>
 *     <button onClick={() => setState(prev => !prev)}>切换</button>
 *     {state && (
 *       <div style={{ opacity: transitionState ? 1 : 0, transition: 'opacity 300ms' }}>
 *         内容
 *       </div>
 *     )}
 *   </>
 * )
 * ```
 */
export function usePresenceState(
  initialState: boolean | (() => boolean) = false,
  options?: UsePresenceStateOptions
): [boolean, Dispatch<SetStateAction<boolean>>, boolean] {
  const { delay, customRaf } = resolveUsePresenceStateOptions(options)

  const [state, setStateRaw] = useState(() => {
    if (typeof initialState !== 'boolean' && typeof initialState !== 'function') {
      throw new OmnError(usePresenceState.name, '输入参数 "initialState" 仅支持布尔值或返回布尔值的函数。')
    }

    const value = typeof initialState === 'function' ? initialState() : initialState

    if (typeof value !== 'boolean') {
      throw new OmnError(usePresenceState.name, '输入参数 "initialState" 的函数返回值仅支持布尔值。')
    }

    return value
  })

  const [transitionState, setTransitionStateRaw] = useState(state)

  const stateRef = useRef(state)
  const transitionStateRef = useRef(transitionState)
  const cancelFrameRef = useRef<(() => void) | undefined>(undefined)
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const delayRef = useRef(delay)
  const customRafRef = useRef(customRaf)
  const mountedRef = useRef(true)

  useEffect(() => {
    delayRef.current = delay
    customRafRef.current = customRaf
  }, [delay, customRaf])

  useEffect(() => {
    mountedRef.current = true

    return () => {
      mountedRef.current = false

      if (cancelFrameRef.current !== undefined) {
        cancelFrameRef.current()
        cancelFrameRef.current = undefined
      }

      if (timerRef.current !== undefined) {
        clearTimeout(timerRef.current)
        timerRef.current = undefined
      }
    }
  }, [])

  const setState = useCallback<Dispatch<SetStateAction<boolean>>>(action => {
    if (!mountedRef.current) {
      return
    }

    const currentState = stateRef.current
    const nextState = typeof action === 'function' ? action(currentState) : action

    if (typeof nextState !== 'boolean') {
      throw new OmnError('usePresenceState', 'setState 的参数仅支持布尔值或返回布尔值的函数。')
    }

    const showTransition = () => {
      if (cancelFrameRef.current !== undefined) {
        return
      }

      let settled = false

      const cancel = customRafRef.current(() => {
        settled = true
        cancelFrameRef.current = undefined
        transitionStateRef.current = true
        setTransitionStateRaw(true)
      })

      if (typeof cancel !== 'function') {
        throw new OmnError('usePresenceState', '配置项 "customRaf" 必须返回取消函数。')
      }

      if (!settled) {
        cancelFrameRef.current = cancel
      }
    }

    if (nextState === currentState) {
      if (nextState && !transitionStateRef.current) {
        if (timerRef.current !== undefined) {
          clearTimeout(timerRef.current)
          timerRef.current = undefined
        }

        showTransition()
      }

      return
    }

    if (nextState) {
      if (timerRef.current !== undefined) {
        clearTimeout(timerRef.current)
        timerRef.current = undefined
      }

      stateRef.current = true
      setStateRaw(true)

      if (!transitionStateRef.current) {
        showTransition()
      }

      return
    }

    if (cancelFrameRef.current !== undefined) {
      cancelFrameRef.current()
      cancelFrameRef.current = undefined
    }

    if (timerRef.current !== undefined) {
      return
    }

    if (!transitionStateRef.current) {
      stateRef.current = false
      setStateRaw(false)
      return
    }

    transitionStateRef.current = false
    setTransitionStateRaw(false)

    const exitDelay = delayRef.current

    if (exitDelay <= 0) {
      stateRef.current = false
      setStateRaw(false)
      return
    }

    timerRef.current = setTimeout(() => {
      timerRef.current = undefined
      stateRef.current = false
      setStateRaw(false)
    }, exitDelay)
  }, [])

  return [state, setState, transitionState]
}
