import { act, createElement, type Dispatch, type ReactElement, type SetStateAction } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import { OmnError } from '../../src'
import { usePresenceState, type UsePresenceStateOptions } from '../../src/react/use-presence-state'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

describe(`usePresenceState`, () => {
  let roots: Root[] = []

  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    for (const root of roots) {
      act(() => root.unmount())
    }
    roots = []
    document.body.innerHTML = ''
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  function render(element: ReactElement) {
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    roots.push(root)
    act(() => root.render(element))
    return { container, root }
  }

  function createTestComponent() {
    let setter: Dispatch<SetStateAction<boolean>> | undefined

    function TestComponent({
      initialState = false,
      options,
    }: {
      initialState?: boolean | (() => boolean)
      options?: UsePresenceStateOptions
    }) {
      const [state, setState, transitionState] = usePresenceState(initialState, options)
      setter = setState
      return createElement('span', null, `${state}-${transitionState}`)
    }

    return {
      TestComponent,
      getSetter: () => {
        if (setter === undefined) {
          throw new Error('setState 尚未就绪')
        }
        return setter
      },
    }
  }

  test(`初始值为 false 时，state 与 transitionState 均为 false`, () => {
    const { TestComponent } = createTestComponent()
    const { container } = render(createElement(TestComponent))

    expect(container.textContent).toBe('false-false')
  })

  test(`初始值为 true 时，state 与 transitionState 均为 true`, () => {
    const { TestComponent } = createTestComponent()
    const { container } = render(createElement(TestComponent, { initialState: true }))

    expect(container.textContent).toBe('true-true')
  })

  test(`支持惰性初始化函数，且只调用一次`, () => {
    let calls = 0
    const { TestComponent } = createTestComponent()

    const { container, root } = render(
      createElement(TestComponent, {
        initialState: () => {
          calls += 1
          return true
        },
      })
    )

    expect(container.textContent).toBe('true-true')
    expect(calls).toBe(1)

    act(() => root.render(createElement(TestComponent, { initialState: false })))

    expect(container.textContent).toBe('true-true')
    expect(calls).toBe(1)
  })

  test(`从 false 设为 true 时，state 立即变为 true，transitionState 在下一帧变为 true`, () => {
    const { TestComponent, getSetter } = createTestComponent()
    const { container } = render(createElement(TestComponent))

    act(() => getSetter()(true))
    expect(container.textContent).toBe('true-false')

    act(() => {
      vi.advanceTimersToNextFrame()
    })
    expect(container.textContent).toBe('true-true')
  })

  test(`从 true 设为 false 且配置 delay 时，transitionState 立即变为 false，state 在延迟后变为 false`, () => {
    const { TestComponent, getSetter } = createTestComponent()
    const { container } = render(createElement(TestComponent, { initialState: true, options: { delay: 500 } }))

    act(() => getSetter()(false))
    expect(container.textContent).toBe('true-false')

    act(() => {
      vi.advanceTimersByTime(499)
    })
    expect(container.textContent).toBe('true-false')

    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(container.textContent).toBe('false-false')
  })

  test(`未配置 delay 时，从 true 设为 false 后立即卸载`, () => {
    const { TestComponent, getSetter } = createTestComponent()
    const { container } = render(createElement(TestComponent, { initialState: true }))

    act(() => getSetter()(false))

    expect(container.textContent).toBe('false-false')
    expect(vi.getTimerCount()).toBe(0)
  })

  test(`支持函数式更新`, () => {
    const { TestComponent, getSetter } = createTestComponent()
    const { container } = render(createElement(TestComponent))

    act(() => getSetter()(prev => !prev))
    expect(container.textContent).toBe('true-false')

    act(() => {
      vi.advanceTimersToNextFrame()
    })
    expect(container.textContent).toBe('true-true')

    act(() => getSetter()(prev => !prev))
    expect(container.textContent).toBe('false-false')
  })

  test(`进入动画尚未开始时设为 false，直接取消并卸载`, () => {
    const { TestComponent, getSetter } = createTestComponent()
    const { container } = render(createElement(TestComponent, { options: { delay: 500 } }))

    act(() => getSetter()(true))
    expect(container.textContent).toBe('true-false')

    act(() => getSetter()(false))
    expect(container.textContent).toBe('false-false')

    act(() => {
      vi.advanceTimersToNextFrame()
      vi.advanceTimersByTime(500)
    })
    expect(container.textContent).toBe('false-false')
    expect(vi.getTimerCount()).toBe(0)
  })

  test(`退出延迟期间设为 true 时，取消卸载并恢复可见`, () => {
    const { TestComponent, getSetter } = createTestComponent()
    const { container } = render(createElement(TestComponent, { initialState: true, options: { delay: 500 } }))

    act(() => getSetter()(false))
    expect(container.textContent).toBe('true-false')

    act(() => getSetter()(true))
    expect(container.textContent).toBe('true-false')

    act(() => {
      vi.advanceTimersToNextFrame()
    })
    expect(container.textContent).toBe('true-true')

    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(container.textContent).toBe('true-true')
    expect(vi.getTimerCount()).toBe(0)
  })

  test(`退出延迟期间重复设为 false 不重置定时器`, () => {
    const { TestComponent, getSetter } = createTestComponent()
    const { container } = render(createElement(TestComponent, { initialState: true, options: { delay: 500 } }))

    act(() => getSetter()(false))
    act(() => {
      vi.advanceTimersByTime(300)
    })
    act(() => getSetter()(false))
    act(() => {
      vi.advanceTimersByTime(200)
    })

    expect(container.textContent).toBe('false-false')
  })

  test(`重复设置相同值不触发额外更新`, () => {
    const { TestComponent, getSetter } = createTestComponent()
    const { container } = render(createElement(TestComponent))

    act(() => getSetter()(false))
    expect(container.textContent).toBe('false-false')

    act(() => getSetter()(true))
    act(() => {
      vi.advanceTimersToNextFrame()
    })
    expect(container.textContent).toBe('true-true')

    act(() => getSetter()(true))
    expect(container.textContent).toBe('true-true')
    expect(vi.getTimerCount()).toBe(0)
  })

  test(`delay 配置变化后使用新的延迟时长`, () => {
    const { TestComponent, getSetter } = createTestComponent()
    const { container, root } = render(createElement(TestComponent, { initialState: true, options: { delay: 1000 } }))

    act(() => {
      root.render(createElement(TestComponent, { initialState: true, options: { delay: 2000 } }))
    })
    act(() => getSetter()(false))

    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(container.textContent).toBe('true-false')

    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(container.textContent).toBe('false-false')
  })

  test(`卸载时取消挂起的 raf 与定时器`, () => {
    const cancelRaf = vi.spyOn(globalThis, 'cancelAnimationFrame')
    const clearTimeoutSpy = vi.spyOn(globalThis, 'clearTimeout')
    const { TestComponent, getSetter } = createTestComponent()
    const { root } = render(createElement(TestComponent, { initialState: true, options: { delay: 500 } }))

    act(() => getSetter()(false))
    expect(vi.getTimerCount()).toBe(1)

    act(() => root.unmount())
    roots = roots.filter(item => item !== root)

    expect(vi.getTimerCount()).toBe(0)
    expect(clearTimeoutSpy).toHaveBeenCalled()
    expect(cancelRaf).not.toHaveBeenCalled()

    const { TestComponent: EnterTestComponent, getSetter: getEnterSetter } = createTestComponent()
    const { root: enterRoot } = render(createElement(EnterTestComponent))

    act(() => getEnterSetter()(true))
    act(() => enterRoot.unmount())
    roots = roots.filter(item => item !== enterRoot)

    expect(cancelRaf).toHaveBeenCalled()
  })

  test(`支持通过 customRaf 自定义帧调度函数`, () => {
    const callbacks: Array<() => void> = []
    const cancel = vi.fn()
    const customRaf = vi.fn((callback: () => void) => {
      callbacks.push(callback)
      return cancel
    })
    const { TestComponent, getSetter } = createTestComponent()
    const { container } = render(createElement(TestComponent, { options: { customRaf } }))

    act(() => getSetter()(true))
    expect(container.textContent).toBe('true-false')
    expect(customRaf).toHaveBeenCalledTimes(1)
    expect(cancel).not.toHaveBeenCalled()

    act(() => {
      callbacks[0]()
    })
    expect(container.textContent).toBe('true-true')

    const { TestComponent: CancelTestComponent, getSetter: getCancelSetter } = createTestComponent()
    render(createElement(CancelTestComponent, { options: { customRaf } }))

    act(() => getCancelSetter()(true))
    act(() => getCancelSetter()(false))
    expect(cancel).toHaveBeenCalledTimes(1)
  })

  test(`自定义 customRaf 同步执行回调时正常工作`, () => {
    const customRaf = vi.fn((callback: () => void) => {
      callback()
      return vi.fn()
    })
    const { TestComponent, getSetter } = createTestComponent()
    const { container } = render(createElement(TestComponent, { options: { customRaf } }))

    act(() => getSetter()(true))
    expect(container.textContent).toBe('true-true')
  })

  test(`运行环境不存在 requestAnimationFrame 时使用 setTimeout 代替`, () => {
    vi.stubGlobal('requestAnimationFrame', undefined)
    vi.stubGlobal('cancelAnimationFrame', undefined)

    const { TestComponent, getSetter } = createTestComponent()
    const { container } = render(createElement(TestComponent))

    act(() => getSetter()(true))
    expect(container.textContent).toBe('true-false')

    act(() => {
      vi.advanceTimersByTime(15)
    })
    expect(container.textContent).toBe('true-false')

    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(container.textContent).toBe('true-true')

    vi.unstubAllGlobals()
  })

  test(`卸载时取消通过 setTimeout 回退调度的帧`, () => {
    vi.stubGlobal('requestAnimationFrame', undefined)
    vi.stubGlobal('cancelAnimationFrame', undefined)

    const { TestComponent, getSetter } = createTestComponent()
    const { root } = render(createElement(TestComponent))

    act(() => getSetter()(true))
    expect(vi.getTimerCount()).toBe(1)

    act(() => root.unmount())
    roots = roots.filter(item => item !== root)

    expect(vi.getTimerCount()).toBe(0)
    vi.unstubAllGlobals()
  })

  test(`自定义 customRaf 未返回取消函数时报错`, () => {
    const { TestComponent, getSetter } = createTestComponent()
    render(createElement(TestComponent, { options: { customRaf: () => undefined as any } }))

    expect(() => act(() => getSetter()(true))).toThrow(OmnError)
  })

  test(`服务端渲染时初始值一致，且不调度浏览器任务`, () => {
    function ServerComponent() {
      const [state, , transitionState] = usePresenceState(true)
      return createElement('span', null, `${state}-${transitionState}`)
    }

    expect(renderToString(createElement(ServerComponent))).toBe('<span>true-true</span>')
    expect(vi.getTimerCount()).toBe(0)
  })

  test(`错误的配置项`, () => {
    function renderWithOptions(options: any) {
      function TestComponent() {
        usePresenceState(false, options)
        return null
      }
      return () => renderToString(createElement(TestComponent))
    }

    expect(renderWithOptions(null)).toThrow(OmnError)
    expect(renderWithOptions('1')).toThrow(OmnError)
    expect(renderWithOptions([])).toThrow(OmnError)

    for (const delay of [-1, NaN, Infinity, -Infinity, '1000', null]) {
      expect(renderWithOptions({ delay })).toThrow(OmnError)
    }

    for (const customRaf of [1, 'raf', null, {}]) {
      expect(renderWithOptions({ customRaf })).toThrow(OmnError)
    }
  })

  test(`错误的输入参数`, () => {
    function renderWithInitialState(initialState: any) {
      function TestComponent() {
        usePresenceState(initialState)
        return null
      }
      return () => renderToString(createElement(TestComponent))
    }

    for (const initialState of [1, 'true', null, {}]) {
      expect(renderWithInitialState(initialState)).toThrow(OmnError)
    }

    expect(renderWithInitialState(() => 'true')).toThrow(OmnError)
    expect(renderWithInitialState(() => 1)).toThrow(OmnError)
  })

  test(`setState 传入非布尔值时报错`, () => {
    const { TestComponent, getSetter } = createTestComponent()
    render(createElement(TestComponent))

    expect(() => getSetter()('true' as any)).toThrow(OmnError)
  })
})
