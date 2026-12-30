import { renderToString } from '@vue/server-renderer'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { createApp, createSSRApp, defineComponent, h, nextTick, ref } from 'vue'

import { OmnError } from '../../src'
import { usePresenceState, type UsePresenceStateOptions } from '../../src/vue/use-presence-state'

describe(`usePresenceState`, () => {
  let app: ReturnType<typeof createApp> | undefined

  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    app?.unmount()
    app = undefined
    document.body.innerHTML = ''
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  function mount(component: ReturnType<typeof defineComponent>) {
    const container = document.createElement('div')
    document.body.append(container)
    app = createApp(component)
    app.config.warnHandler = () => {}
    app.config.errorHandler = error => {
      throw error
    }
    app.mount(container)
    return container
  }

  function unmount() {
    app?.unmount()
    app = undefined
  }

  function createTestComponent(options?: UsePresenceStateOptions, initialVisible = false) {
    const visible = ref(initialVisible)

    const TestComponent = defineComponent({
      setup() {
        const { state, transitionState } = usePresenceState(visible, options)
        return () => h('span', null, `${state.value}-${transitionState.value}`)
      },
    })

    return { visible, TestComponent }
  }

  test(`初始值为 false 时，state 与 transitionState 均为 false`, () => {
    const { TestComponent } = createTestComponent()
    const container = mount(TestComponent)

    expect(container.textContent).toBe('false-false')
  })

  test(`初始值为 true 时，state 与 transitionState 均为 true`, () => {
    const { TestComponent } = createTestComponent(undefined, true)
    const container = mount(TestComponent)

    expect(container.textContent).toBe('true-true')
  })

  test(`支持普通布尔值作为来源`, () => {
    const TestComponent = defineComponent({
      setup() {
        const { state, transitionState } = usePresenceState(true)
        return () => h('span', null, `${state.value}-${transitionState.value}`)
      },
    })
    const container = mount(TestComponent)

    expect(container.textContent).toBe('true-true')
    expect(vi.getTimerCount()).toBe(0)
  })

  test(`支持 getter 作为来源，响应式依赖变化时正常更新`, async () => {
    const visible = ref(false)
    const TestComponent = defineComponent({
      setup() {
        const { state, transitionState } = usePresenceState(() => visible.value)
        return () => h('span', null, `${state.value}-${transitionState.value}`)
      },
    })
    const container = mount(TestComponent)

    expect(container.textContent).toBe('false-false')

    visible.value = true
    await nextTick()
    expect(container.textContent).toBe('true-false')

    vi.advanceTimersToNextFrame()
    await nextTick()
    expect(container.textContent).toBe('true-true')
  })

  test(`来源从 false 变为 true 时，state 立即变为 true，transitionState 在下一帧变为 true`, async () => {
    const { visible, TestComponent } = createTestComponent()
    const container = mount(TestComponent)

    visible.value = true
    await nextTick()
    expect(container.textContent).toBe('true-false')

    vi.advanceTimersToNextFrame()
    await nextTick()
    expect(container.textContent).toBe('true-true')
  })

  test(`来源从 true 变为 false 且配置 delay 时，transitionState 立即变为 false，state 在延迟后变为 false`, async () => {
    const { visible, TestComponent } = createTestComponent({ delay: 500 }, true)
    const container = mount(TestComponent)

    visible.value = false
    await nextTick()
    expect(container.textContent).toBe('true-false')

    vi.advanceTimersByTime(499)
    await nextTick()
    expect(container.textContent).toBe('true-false')

    vi.advanceTimersByTime(1)
    await nextTick()
    expect(container.textContent).toBe('false-false')
  })

  test(`未配置 delay 时，来源从 true 变为 false 后立即卸载`, async () => {
    const { visible, TestComponent } = createTestComponent(undefined, true)
    const container = mount(TestComponent)

    visible.value = false
    await nextTick()

    expect(container.textContent).toBe('false-false')
    expect(vi.getTimerCount()).toBe(0)
  })

  test(`进入动画尚未开始时来源变为 false，直接取消并卸载`, async () => {
    const { visible, TestComponent } = createTestComponent({ delay: 500 })
    const container = mount(TestComponent)

    visible.value = true
    await nextTick()
    expect(container.textContent).toBe('true-false')

    visible.value = false
    await nextTick()
    expect(container.textContent).toBe('false-false')

    vi.advanceTimersToNextFrame()
    vi.advanceTimersByTime(500)
    await nextTick()
    expect(container.textContent).toBe('false-false')
    expect(vi.getTimerCount()).toBe(0)
  })

  test(`退出延迟期间来源恢复为 true 时，取消卸载并恢复可见`, async () => {
    const { visible, TestComponent } = createTestComponent({ delay: 500 }, true)
    const container = mount(TestComponent)

    visible.value = false
    await nextTick()
    expect(container.textContent).toBe('true-false')

    visible.value = true
    await nextTick()
    expect(container.textContent).toBe('true-false')

    vi.advanceTimersToNextFrame()
    await nextTick()
    expect(container.textContent).toBe('true-true')

    vi.advanceTimersByTime(1000)
    await nextTick()
    expect(container.textContent).toBe('true-true')
    expect(vi.getTimerCount()).toBe(0)
  })

  test(`退出延迟期间来源保持 false 不重置定时器`, async () => {
    const { visible, TestComponent } = createTestComponent({ delay: 500 }, true)
    const container = mount(TestComponent)

    visible.value = false
    vi.advanceTimersByTime(300)
    visible.value = false
    vi.advanceTimersByTime(200)
    await nextTick()

    expect(container.textContent).toBe('false-false')
  })

  test(`来源保持 true 时不触发额外更新`, async () => {
    const { visible, TestComponent } = createTestComponent()
    const container = mount(TestComponent)

    visible.value = true
    vi.advanceTimersToNextFrame()
    await nextTick()
    expect(container.textContent).toBe('true-true')

    visible.value = true
    await nextTick()
    expect(container.textContent).toBe('true-true')
    expect(vi.getTimerCount()).toBe(0)
  })

  test(`卸载时取消挂起的 raf 与定时器，且此后的来源变化不再生效`, async () => {
    const cancelRaf = vi.spyOn(globalThis, 'cancelAnimationFrame')
    const clearTimeoutSpy = vi.spyOn(globalThis, 'clearTimeout')
    const { visible, TestComponent } = createTestComponent({ delay: 500 }, true)
    mount(TestComponent)

    visible.value = false
    expect(vi.getTimerCount()).toBe(1)

    unmount()

    expect(vi.getTimerCount()).toBe(0)
    expect(clearTimeoutSpy).toHaveBeenCalled()
    expect(cancelRaf).not.toHaveBeenCalled()

    const { visible: enterVisible, TestComponent: EnterTestComponent } = createTestComponent()
    mount(EnterTestComponent)

    enterVisible.value = true
    unmount()

    expect(cancelRaf).toHaveBeenCalled()

    enterVisible.value = false
    expect(vi.getTimerCount()).toBe(0)
    expect(cancelRaf).toHaveBeenCalledTimes(1)
  })

  test(`支持通过 customRaf 自定义帧调度函数`, async () => {
    const callbacks: Array<() => void> = []
    const cancel = vi.fn()
    const customRaf = vi.fn((callback: () => void) => {
      callbacks.push(callback)
      return cancel
    })
    const { visible, TestComponent } = createTestComponent({ customRaf })
    const container = mount(TestComponent)

    visible.value = true
    await nextTick()
    expect(container.textContent).toBe('true-false')
    expect(customRaf).toHaveBeenCalledTimes(1)
    expect(cancel).not.toHaveBeenCalled()

    callbacks[0]()
    await nextTick()
    expect(container.textContent).toBe('true-true')

    const { visible: cancelVisible, TestComponent: CancelTestComponent } = createTestComponent({ customRaf })
    mount(CancelTestComponent)

    cancelVisible.value = true
    cancelVisible.value = false
    expect(cancel).toHaveBeenCalledTimes(1)
  })

  test(`自定义 customRaf 同步执行回调时正常工作`, async () => {
    const customRaf = vi.fn((callback: () => void) => {
      callback()
      return vi.fn()
    })
    const { visible, TestComponent } = createTestComponent({ customRaf })
    const container = mount(TestComponent)

    visible.value = true
    await nextTick()
    expect(container.textContent).toBe('true-true')
  })

  test(`运行环境不存在 requestAnimationFrame 时使用 setTimeout 代替`, async () => {
    vi.stubGlobal('requestAnimationFrame', undefined)
    vi.stubGlobal('cancelAnimationFrame', undefined)

    const { visible, TestComponent } = createTestComponent()
    const container = mount(TestComponent)

    visible.value = true
    await nextTick()
    expect(container.textContent).toBe('true-false')

    vi.advanceTimersByTime(15)
    await nextTick()
    expect(container.textContent).toBe('true-false')

    vi.advanceTimersByTime(1)
    await nextTick()
    expect(container.textContent).toBe('true-true')
  })

  test(`卸载时取消通过 setTimeout 回退调度的帧`, () => {
    vi.stubGlobal('requestAnimationFrame', undefined)
    vi.stubGlobal('cancelAnimationFrame', undefined)

    const { visible, TestComponent } = createTestComponent()
    mount(TestComponent)

    visible.value = true
    expect(vi.getTimerCount()).toBe(1)

    unmount()

    expect(vi.getTimerCount()).toBe(0)
  })

  test(`自定义 customRaf 未返回取消函数时报错`, () => {
    let captured: unknown
    const { visible, TestComponent } = createTestComponent({ customRaf: () => undefined as any })
    const appInstance = createApp(TestComponent)
    appInstance.config.warnHandler = () => {}
    appInstance.config.errorHandler = error => {
      captured = error
    }
    appInstance.mount(document.createElement('div'))

    visible.value = true

    expect(captured).toBeInstanceOf(OmnError)
    appInstance.unmount()
  })

  test(`来源不是布尔值时报错`, () => {
    function mountWithSource(source: any) {
      const TestComponent = defineComponent({
        setup() {
          usePresenceState(source)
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

    expect(mountWithSource('true')).toThrow(OmnError)
    expect(mountWithSource(null)).toThrow(OmnError)
    expect(mountWithSource(() => 'true')).toThrow(OmnError)

    const invalidVisible = ref(false as any)
    const TestComponent = defineComponent({
      setup() {
        usePresenceState(invalidVisible)
        return () => null
      },
    })
    let captured: unknown
    const appInstance = createApp(TestComponent)
    appInstance.config.warnHandler = () => {}
    appInstance.config.errorHandler = error => {
      captured = error
    }
    appInstance.mount(document.createElement('div'))

    invalidVisible.value = 'true'

    expect(captured).toBeInstanceOf(OmnError)
    appInstance.unmount()
  })

  test(`服务端渲染时初始值一致，且不调度浏览器任务`, async () => {
    const visible = ref(true)
    const TestComponent = defineComponent({
      setup() {
        const { state, transitionState } = usePresenceState(visible)
        return () => h('span', null, `${state.value}-${transitionState.value}`)
      },
    })

    await expect(renderToString(createSSRApp(TestComponent))).resolves.toBe('<span>true-true</span>')
    expect(vi.getTimerCount()).toBe(0)
  })

  test(`错误的配置项`, () => {
    function mountWithOptions(options: any) {
      const TestComponent = defineComponent({
        setup() {
          usePresenceState(false, options)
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

    for (const delay of [-1, NaN, Infinity, -Infinity, '1000', null]) {
      expect(mountWithOptions({ delay })).toThrow(OmnError)
    }

    for (const customRaf of [1, 'raf', null, {}]) {
      expect(mountWithOptions({ customRaf })).toThrow(OmnError)
    }
  })
})
