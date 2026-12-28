import { act, createElement, useState, type ReactElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import { OmnError } from '../../src'
import { useFresh } from '../../src/react/use-fresh'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

describe(`useFresh`, () => {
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
    Reflect.deleteProperty(document, 'visibilityState')
    vi.useRealTimers()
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

  test(`首次渲染时计算并返回结果`, () => {
    function TestComponent() {
      const value = useFresh(() => 'omn', [])
      return createElement('span', null, value)
    }

    const { container } = render(createElement(TestComponent))

    expect(container.textContent).toBe('omn')
  })

  test(`依赖不变时不重新计算`, () => {
    let calls = 0

    function TestComponent() {
      const [count, setCount] = useState(0)

      const value = useFresh(() => {
        calls += 1
        return calls
      }, [])

      return createElement('button', { onClick: () => setCount(count + 1) }, String(value))
    }

    const { container } = render(createElement(TestComponent))

    expect(calls).toBe(1)
    expect(container.textContent).toBe('1')

    act(() => {
      container.querySelector('button')!.click()
    })

    expect(calls).toBe(1)
    expect(container.textContent).toBe('1')
  })

  test(`依赖变化时重新计算`, () => {
    let calls = 0

    function TestComponent({ id }: { id: number }) {
      const value = useFresh(() => {
        calls += 1
        return `${id}-${calls}`
      }, [id])

      return createElement('span', null, value)
    }

    const { container, root } = render(createElement(TestComponent, { id: 1 }))

    expect(container.textContent).toBe('1-1')

    act(() => root.render(createElement(TestComponent, { id: 2 })))

    expect(calls).toBe(2)
    expect(container.textContent).toBe('2-2')
  })

  test(`按 interval 配置定时重新计算`, async () => {
    let calls = 0

    function TestComponent() {
      const value = useFresh(() => ++calls, [], { interval: 1000 })
      return createElement('span', null, String(value))
    }

    const { container } = render(createElement(TestComponent))

    expect(container.textContent).toBe('1')

    await act(async () => {
      vi.advanceTimersByTime(1000)
    })
    expect(container.textContent).toBe('2')

    await act(async () => {
      vi.advanceTimersByTime(1000)
    })
    expect(container.textContent).toBe('3')
  })

  test(`未配置 interval 或 interval 为 0 时不启动定时器`, async () => {
    let calls = 0

    function TestComponent() {
      const value = useFresh(() => ++calls, [], { interval: 0 })
      return createElement('span', null, String(value))
    }

    const { container } = render(createElement(TestComponent))

    await act(async () => {
      vi.advanceTimersByTime(10000)
    })

    expect(calls).toBe(1)
    expect(container.textContent).toBe('1')
  })

  test(`开启 revalidateOnFocus 后，页面重新获得焦点时重新计算`, async () => {
    let calls = 0

    function TestComponent() {
      const value = useFresh(() => ++calls, [], { revalidateOnFocus: true })
      return createElement('span', null, String(value))
    }

    const { container } = render(createElement(TestComponent))

    await act(async () => {
      window.dispatchEvent(new Event('focus'))
    })

    expect(calls).toBe(2)
    expect(container.textContent).toBe('2')
  })

  test(`开启 revalidateOnFocus 后，页面重新可见时重新计算，不可见时不重新计算`, async () => {
    let calls = 0
    let visibilityState: DocumentVisibilityState = 'hidden'
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => visibilityState,
    })

    function TestComponent() {
      const value = useFresh(() => ++calls, [], { revalidateOnFocus: true })
      return createElement('span', null, String(value))
    }

    const { container } = render(createElement(TestComponent))

    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'))
    })
    expect(calls).toBe(1)

    visibilityState = 'visible'
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'))
    })
    expect(calls).toBe(2)
    expect(container.textContent).toBe('2')
  })

  test(`默认不监听焦点与可见性`, async () => {
    let calls = 0

    function TestComponent() {
      const value = useFresh(() => ++calls, [])
      return createElement('span', null, String(value))
    }

    render(createElement(TestComponent))

    await act(async () => {
      window.dispatchEvent(new Event('focus'))
      document.dispatchEvent(new Event('visibilitychange'))
    })

    expect(calls).toBe(1)
  })

  test(`卸载后停止定时器并移除事件监听`, () => {
    function TestComponent() {
      const value = useFresh(() => 'omn', [], { interval: 1000, revalidateOnFocus: true })
      return createElement('span', null, value)
    }

    const windowRemoveListener = vi.spyOn(window, 'removeEventListener')
    const documentRemoveListener = vi.spyOn(document, 'removeEventListener')

    const { root } = render(createElement(TestComponent))

    expect(vi.getTimerCount()).toBe(1)

    act(() => root.unmount())
    roots = roots.filter(item => item !== root)

    expect(vi.getTimerCount()).toBe(0)
    expect(windowRemoveListener).toHaveBeenCalledWith('focus', expect.any(Function))
    expect(documentRemoveListener).toHaveBeenCalledWith('visibilitychange', expect.any(Function))
  })

  test(`服务端渲染正常返回结果，且不注册浏览器事件`, () => {
    const documentListener = vi.spyOn(document, 'addEventListener')
    const windowListener = vi.spyOn(window, 'addEventListener')

    function TestComponent() {
      const value = useFresh(() => 'omn', [], { interval: 1000, revalidateOnFocus: true })
      return createElement('span', null, value)
    }

    expect(renderToString(createElement(TestComponent))).toBe('<span>omn</span>')
    expect(documentListener).not.toHaveBeenCalled()
    expect(windowListener).not.toHaveBeenCalled()
    expect(vi.getTimerCount()).toBe(0)
  })

  test(`配置项改变时更新定时器`, async () => {
    let calls = 0

    function TestComponent({ interval }: { interval: number }) {
      const value = useFresh(() => ++calls, [], { interval })
      return createElement('span', null, String(value))
    }

    const { container, root } = render(createElement(TestComponent, { interval: 1000 }))

    await act(async () => {
      vi.advanceTimersByTime(1000)
    })
    expect(calls).toBe(2)

    act(() => root.render(createElement(TestComponent, { interval: 2000 })))

    await act(async () => {
      vi.advanceTimersByTime(1000)
    })
    expect(calls).toBe(2)

    await act(async () => {
      vi.advanceTimersByTime(1000)
    })
    expect(calls).toBe(3)
    expect(container.textContent).toBe('3')
  })

  test(`错误的配置项`, () => {
    function renderWithOptions(options: any) {
      function TestComponent() {
        useFresh(() => 'omn', [], options)
        return null
      }
      return () => renderToString(createElement(TestComponent))
    }

    expect(renderWithOptions(null)).toThrow(OmnError)
    expect(renderWithOptions('1')).toThrow(OmnError)
    expect(renderWithOptions([])).toThrow(OmnError)

    for (const interval of [-1, NaN, Infinity, -Infinity, '1000', null]) {
      expect(renderWithOptions({ interval })).toThrow(OmnError)
    }

    for (const revalidateOnFocus of [1, 'true', null]) {
      expect(renderWithOptions({ revalidateOnFocus })).toThrow(OmnError)
    }
  })

  test(`错误的输入参数`, () => {
    function renderWithArgs(factory: any, deps: any) {
      function TestComponent() {
        useFresh(factory, deps)
        return null
      }
      return () => renderToString(createElement(TestComponent))
    }

    expect(renderWithArgs('omn', [])).toThrow(OmnError)
    expect(renderWithArgs(null, [])).toThrow(OmnError)
    expect(renderWithArgs(() => 'omn', undefined)).toThrow(OmnError)
    expect(renderWithArgs(() => 'omn', 'deps')).toThrow(OmnError)
  })
})
