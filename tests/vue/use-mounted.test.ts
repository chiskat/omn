import { renderToString } from '@vue/server-renderer'
import { afterEach, describe, expect, test } from 'vitest'
import { createApp, createSSRApp, h, nextTick } from 'vue'

import { useMounted } from '../../src/vue/use-mounted'

describe(`useMounted`, () => {
  let app: ReturnType<typeof createApp> | undefined

  afterEach(() => {
    app?.unmount()
    app = undefined
  })

  test(`服务器渲染时返回 false，组件挂载后返回 true`, async () => {
    const TestComponent = {
      setup() {
        const isMounted = useMounted()
        return () => h('span', String(isMounted.value))
      },
    }

    await expect(renderToString(createSSRApp(TestComponent))).resolves.toBe('<span>false</span>')

    const container = document.createElement('div')
    document.body.append(container)
    app = createApp(TestComponent)
    app.mount(container)
    await nextTick()

    expect(container.textContent).toBe('true')
  })
})
