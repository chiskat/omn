import { renderToString } from '@vue/server-renderer'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { createApp, createSSRApp, defineComponent, h, nextTick, ref } from 'vue'

import { OmnError } from '../../src'
import { useFresh } from '../../src/vue/use-fresh'

describe(`useFresh`, () => {
  let app: ReturnType<typeof createApp> | undefined

  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    app?.unmount()
    app = undefined
    document.body.innerHTML = ''
    Reflect.deleteProperty(document, 'visibilityState')
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  function mount(component: ReturnType<typeof defineComponent>) {
    const container = document.createElement('div')
    document.body.append(container)
    app = createApp(component)
    app.mount(container)
    return container
  }

  test(`首次渲染时计算并返回结果`, () => {
    const TestComponent = defineComponent({
      setup() {
        const value = useFresh(() => 'omn')
        return () => h('span', value.value)
      },
    })

    const container = mount(TestComponent)

    expect(container.textContent).toBe('omn')
  })

  test(`响应式依赖变化时重新计算`, async () => {
    let calls = 0
    const id = ref(1)

    const TestComponent = defineComponent({
      setup() {
        const value = useFresh(() => {
          calls += 1
          return `${id.value}-${calls}`
        })
        return () => h('span', value.value)
      },
    })

    const container = mount(TestComponent)

    expect(container.textContent).toBe('1-1')

    id.value = 2
    await nextTick()

    expect(calls).toBe(2)
    expect(container.textContent).toBe('2-2')
  })

  test(`依赖不变时不重新计算`, async () => {
    let calls = 0
    const count = ref(0)

    const TestComponent = defineComponent({
      setup() {
        const value = useFresh(() => ++calls)
        return () => h('button', { onClick: () => (count.value += 1) }, `${value.value}-${count.value}`)
      },
    })

    const container = mount(TestComponent)

    expect(calls).toBe(1)
    ;(container.querySelector('button') as HTMLButtonElement).click()
    await nextTick()

    expect(calls).toBe(1)
    expect(container.textContent).toBe('1-1')
  })

  test(`按 interval 配置定时重新计算`, async () => {
    let calls = 0

    const TestComponent = defineComponent({
      setup() {
        const value = useFresh(() => ++calls, { interval: 1000 })
        return () => h('span', String(value.value))
      },
    })

    const container = mount(TestComponent)

    expect(container.textContent).toBe('1')

    vi.advanceTimersByTime(1000)
    await nextTick()
    expect(container.textContent).toBe('2')

    vi.advanceTimersByTime(1000)
    await nextTick()
    expect(container.textContent).toBe('3')
  })

  test(`未配置 interval 或 interval 为 0 时不启动定时器`, async () => {
    let calls = 0

    const TestComponent = defineComponent({
      setup() {
        const value = useFresh(() => ++calls, { interval: 0 })
        return () => h('span', String(value.value))
      },
    })

    const container = mount(TestComponent)

    vi.advanceTimersByTime(10000)
    await nextTick()

    expect(calls).toBe(1)
    expect(container.textContent).toBe('1')
  })

  test(`开启 revalidateOnFocus 后，页面重新获得焦点时重新计算`, async () => {
    let calls = 0

    const TestComponent = defineComponent({
      setup() {
        const value = useFresh(() => ++calls, { revalidateOnFocus: true })
        return () => h('span', String(value.value))
      },
    })

    const container = mount(TestComponent)

    window.dispatchEvent(new Event('focus'))
    await nextTick()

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

    const TestComponent = defineComponent({
      setup() {
        const value = useFresh(() => ++calls, { revalidateOnFocus: true })
        return () => h('span', String(value.value))
      },
    })

    const container = mount(TestComponent)

    document.dispatchEvent(new Event('visibilitychange'))
    await nextTick()
    expect(calls).toBe(1)

    visibilityState = 'visible'
    document.dispatchEvent(new Event('visibilitychange'))
    await nextTick()
    expect(calls).toBe(2)
    expect(container.textContent).toBe('2')
  })

  test(`默认不监听焦点与可见性`, async () => {
    let calls = 0

    const TestComponent = defineComponent({
      setup() {
        const value = useFresh(() => ++calls)
        return () => h('span', String(value.value))
      },
    })

    mount(TestComponent)

    window.dispatchEvent(new Event('focus'))
    document.dispatchEvent(new Event('visibilitychange'))
    await nextTick()

    expect(calls).toBe(1)
  })

  test(`卸载后停止定时器并移除事件监听`, () => {
    const windowRemoveListener = vi.spyOn(window, 'removeEventListener')
    const documentRemoveListener = vi.spyOn(document, 'removeEventListener')

    const TestComponent = defineComponent({
      setup() {
        const value = useFresh(() => 'omn', { interval: 1000, revalidateOnFocus: true })
        return () => h('span', value.value)
      },
    })

    mount(TestComponent)

    expect(vi.getTimerCount()).toBe(1)

    app?.unmount()
    app = undefined

    expect(vi.getTimerCount()).toBe(0)
    expect(windowRemoveListener).toHaveBeenCalledWith('focus', expect.any(Function))
    expect(documentRemoveListener).toHaveBeenCalledWith('visibilitychange', expect.any(Function))
  })

  test(`服务端渲染正常返回结果，且不注册浏览器事件`, async () => {
    const documentListener = vi.spyOn(document, 'addEventListener')
    const windowListener = vi.spyOn(window, 'addEventListener')

    const TestComponent = defineComponent({
      setup() {
        const value = useFresh(() => 'omn', { interval: 1000, revalidateOnFocus: true })
        return () => h('span', value.value)
      },
    })

    await expect(renderToString(createSSRApp(TestComponent))).resolves.toBe('<span>omn</span>')
    expect(documentListener).not.toHaveBeenCalled()
    expect(windowListener).not.toHaveBeenCalled()
    expect(vi.getTimerCount()).toBe(0)
  })

  test(`错误的配置项`, () => {
    function mountWithOptions(options: any) {
      const TestComponent = defineComponent({
        setup() {
          useFresh(() => 'omn', options)
          return () => null
        },
      })
      const appInstance = createApp(TestComponent)
      appInstance.config.warnHandler = () => {}
      appInstance.config.errorHandler = error => {
        throw error
      }
      return () => appInstance.mount(document.createElement('div'))
    }

    expect(mountWithOptions(null)).toThrow(OmnError)
    expect(mountWithOptions('1')).toThrow(OmnError)
    expect(mountWithOptions([])).toThrow(OmnError)

    for (const interval of [-1, NaN, Infinity, -Infinity, '1000', null]) {
      expect(mountWithOptions({ interval })).toThrow(OmnError)
    }

    for (const revalidateOnFocus of [1, 'true', null]) {
      expect(mountWithOptions({ revalidateOnFocus })).toThrow(OmnError)
    }
  })

  test(`错误的输入参数`, () => {
    function mountWithGetter(getter: any) {
      const TestComponent = defineComponent({
        setup() {
          useFresh(getter)
          return () => null
        },
      })
      const appInstance = createApp(TestComponent)
      appInstance.config.warnHandler = () => {}
      appInstance.config.errorHandler = error => {
        throw error
      }
      return () => appInstance.mount(document.createElement('div'))
    }

    expect(mountWithGetter('omn')).toThrow(OmnError)
    expect(mountWithGetter(null)).toThrow(OmnError)
  })
})
