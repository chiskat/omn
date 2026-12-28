import { renderToString as renderVueToString } from '@vue/server-renderer'
import { createElement } from 'react'
import { renderToString as renderReactToString } from 'react-dom/server'
import { describe, expect, test } from 'vitest'
import { createApp, h } from 'vue'

import { intersperse, OmnError } from '../../../src'

// 为 Vue esm-bundler 构建声明特性标志，避免测试时输出警告
Object.assign(globalThis, {
  __VUE_OPTIONS_API__: true,
  __VUE_PROD_DEVTOOLS__: false,
  __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: false,
})

describe(`intersperse`, () => {
  test(`常规用法`, () => {
    expect(intersperse([1, 2, 3], 0)).toEqual([1, 0, 2, 0, 3])
    expect(intersperse(['a', 'b'], '-')).toEqual(['a', '-', 'b'])
    expect(intersperse([1, 2, 3, 4], 'x')).toEqual([1, 'x', 2, 'x', 3, 'x', 4])
  })

  test(`元素少于 2 个时不会插入`, () => {
    expect(intersperse([], 0)).toEqual([])
    expect(intersperse([1], 0)).toEqual([1])
  })

  test(`插入各种类型的元素`, () => {
    expect(intersperse([1, 2], null)).toEqual([1, null, 2])
    expect(intersperse(['a', 'b'], '')).toEqual(['a', '', 'b'])

    const separator = { type: 'separator' }
    const output = intersperse([1, 2], separator)
    expect(output).toEqual([1, separator, 2])
    expect(output[1]).toBe(separator)
  })

  test(`函数形式的分隔符按插入位置索引调用`, () => {
    const calls: number[] = []
    const output = intersperse(['a', 'b', 'c', 'd'], index => {
      calls.push(index)
      return `separator-${index}`
    })

    expect(output).toEqual(['a', 'separator-0', 'b', 'separator-1', 'c', 'separator-2', 'd'])
    expect(calls).toEqual([0, 1, 2])

    let called = 0
    const counter = () => (called += 1)
    expect(intersperse([1], counter)).toEqual([1])
    expect(intersperse([], counter)).toEqual([])
    expect(called).toBe(0)
  })

  test(`函数形式的分隔符可获取上下文信息`, () => {
    const contexts: Array<{ prev: string; next: string; newIndex: number }> = []
    const output = intersperse(['a', 'b', 'c'], (index, context) => {
      contexts.push(context)
      return `${context.prev}-${context.next}@${index}`
    })

    expect(output).toEqual(['a', 'a-b@0', 'b', 'b-c@1', 'c'])
    expect(contexts).toEqual([
      { prev: 'a', next: 'b', newIndex: 1 },
      { prev: 'b', next: 'c', newIndex: 3 },
    ])

    // 上下文对象每次调用都是独立的对象
    expect(contexts[0]).not.toBe(contexts[1])
  })

  test(`上下文中的 newIndex 会扣除此前被跳过的插入位置`, () => {
    const newIndexes: number[] = []
    const output = intersperse(['a', 'b', 'c', 'd'], (index, { newIndex }) => {
      newIndexes.push(newIndex)
      return index === 1 ? undefined : `separator-${index}`
    })

    expect(output).toEqual(['a', 'separator-0', 'b', 'c', 'separator-2', 'd'])
    expect(newIndexes).toEqual([1, 3, 4])

    const canSkipFalseIndexes: number[] = []
    const outputWithUndefined = intersperse(
      ['a', 'b', 'c', 'd'],
      (index, { newIndex }) => {
        canSkipFalseIndexes.push(newIndex)
        return index === 1 ? undefined : newIndex
      },
      { canSkip: false }
    )

    expect(outputWithUndefined).toEqual(['a', 1, 'b', undefined, 'c', 5, 'd'])
    expect(canSkipFalseIndexes).toEqual([1, 3, 5])
  })

  test(`默认跳过 undefined 的插入位置`, () => {
    expect(intersperse([1, 2, 3], undefined)).toEqual([1, 2, 3])
    expect(intersperse([1, 2, 3], index => (index === 1 ? undefined : '-'))).toEqual([1, '-', 2, 3])
    expect(intersperse([1, 2], () => undefined)).toEqual([1, 2])

    const calls: number[] = []
    expect(
      intersperse([1, 2, 3, 4], index => {
        calls.push(index)
        return undefined
      })
    ).toEqual([1, 2, 3, 4])
    expect(calls).toEqual([0, 1, 2])

    expect(intersperse([1, 2], undefined, { canSkip: true })).toEqual([1, 2])
    expect(intersperse([1, 2], undefined, {})).toEqual([1, 2])
  })

  test(`关闭 canSkip 时不允许跳过 undefined 插入`, () => {
    expect(intersperse([1, 2], undefined, { canSkip: false })).toEqual([1, undefined, 2])
    expect(intersperse([1, 2, 3], index => (index === 1 ? undefined : '-'), { canSkip: false })).toEqual([
      1,
      '-',
      2,
      undefined,
      3,
    ])

    const output = intersperse([1, 2, 3], undefined, { canSkip: false })
    expect(output).toHaveLength(5)
    expect(1 in output).toBe(true)
  })

  test(`非 undefined 的插入元素不受 canSkip 影响`, () => {
    expect(intersperse([1, 2], null, { canSkip: true })).toEqual([1, null, 2])
    expect(intersperse([1, 2], null, { canSkip: false })).toEqual([1, null, 2])
  })

  test(`函数本身作为元素插入时需使用函数包裹`, () => {
    const fn = () => 'fn'
    const output = intersperse([1, 2], () => fn)

    expect(output).toEqual([1, fn, 2])
    expect(output[1]).toBe(fn)
  })

  test(`React 渲染时在多个元素之间插入分隔符组件`, () => {
    const tags = ['React', 'Vue', 'Angular']
    const Separator = ({ className }: { className: string }) => createElement('span', { className }, '/')

    const nodes = intersperse(
      tags.map(tag => createElement('span', { key: tag }, tag)),
      index => createElement(Separator, { key: `separator-${index}`, className: 'separator' })
    )

    expect(renderReactToString(createElement('div', null, nodes))).toBe(
      '<div><span>React</span><span class="separator">/</span><span>Vue</span><span class="separator">/</span><span>Angular</span></div>'
    )
  })

  test(`Vue 渲染时在多个元素之间插入分隔符组件`, async () => {
    const tags = ['React', 'Vue', 'Angular']
    const Separator = { setup: () => () => h('span', { class: 'separator' }, '/') }

    const nodes = intersperse(
      tags.map(tag => h('span', { key: tag }, tag)),
      index => h(Separator, { key: `separator-${index}` })
    )
    const html = await renderVueToString(createApp({ render: () => h('div', nodes) }))

    expect(html).toBe(
      '<div><span>React</span><span class="separator">/</span><span>Vue</span><span class="separator">/</span><span>Angular</span></div>'
    )
  })

  test(`保留原数组元素引用，不修改原数组`, () => {
    const first = { id: 1 }
    const second = { id: 2 }
    const input = Object.freeze([first, second])
    const output = intersperse(input, null)

    expect(output).toEqual([first, null, second])
    expect(output[0]).toBe(first)
    expect(output[2]).toBe(second)
    expect(output).not.toBe(input)
  })

  test(`支持只读数组`, () => {
    const input = [1, 2, 3] as const

    expect(intersperse(input, 0)).toEqual([1, 0, 2, 0, 3])
  })

  test(`错误输入`, () => {
    // @ts-expect-error 测试错误传参
    expect(() => intersperse()).toThrow(OmnError)
    // @ts-expect-error 测试错误传参
    expect(() => intersperse(undefined, 0)).toThrow(OmnError)
    // @ts-expect-error 测试错误传参
    expect(() => intersperse(null, 0)).toThrow(OmnError)
    // @ts-expect-error 测试错误传参
    expect(() => intersperse('123', 0)).toThrow(OmnError)
    // @ts-expect-error 测试错误传参
    expect(() => intersperse({ length: 2, 0: 1, 1: 2 }, 0)).toThrow(OmnError)
    // @ts-expect-error 测试错误传参
    expect(() => intersperse([1, 2], 0, { canSkip: 'true' })).toThrow(OmnError)
    // @ts-expect-error 测试错误传参
    expect(() => intersperse([1, 2], 0, { canSkip: 1 })).toThrow(OmnError)
    expect(() => intersperse([1, 2], 0)).not.toThrow()
    expect(() => intersperse([1, 2], 0, {})).not.toThrow()
    expect(() => intersperse([1, 2], 0, { canSkip: false })).not.toThrow()
  })
})
