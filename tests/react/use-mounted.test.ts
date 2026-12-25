import { act, createElement } from 'react'
import { createRoot, hydrateRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, test } from 'vitest'

import { useMounted } from '../../src/react/use-mounted'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

describe(`useMounted`, () => {
  let roots: Root[] = []

  afterEach(() => {
    for (const root of roots) {
      act(() => root.unmount())
    }
    roots = []
    document.body.innerHTML = ''
  })

  test(`服务端渲染时返回 false`, () => {
    function TestComponent() {
      const isMounted = useMounted()
      return createElement('span', null, String(isMounted))
    }

    expect(renderToString(createElement(TestComponent))).toBe('<span>false</span>')
  })

  test(`客户端渲染时首次渲染即返回 true，且不触发额外渲染`, () => {
    let renderCount = 0

    function TestComponent() {
      renderCount += 1
      const isMounted = useMounted()
      return createElement('span', null, String(isMounted))
    }

    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    roots.push(root)

    act(() => root.render(createElement(TestComponent)))

    expect(container.textContent).toBe('true')
    expect(renderCount).toBe(1)
  })

  test(`水合后返回 true`, () => {
    function TestComponent() {
      const isMounted = useMounted()
      return createElement('span', null, String(isMounted))
    }

    const container = document.createElement('div')
    container.innerHTML = renderToString(createElement(TestComponent))
    document.body.append(container)

    let root: Root | undefined
    act(() => {
      root = hydrateRoot(container, createElement(TestComponent))
    })
    if (root) {
      roots.push(root)
    }

    expect(container.textContent).toBe('true')
  })
})
