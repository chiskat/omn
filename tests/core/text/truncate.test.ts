import { describe, expect, test, vi } from 'vitest'

import { lengthOfEn, OmnError, truncate } from '../../../src'

describe(`truncate`, () => {
  test(`未超过截断长度时直接返回原始输入`, () => {
    const formatter = vi.fn((text: string) => `${text}...`)

    expect(truncate('Hello', 5, formatter)).toBe('Hello')
    expect(truncate('Hello', 8, formatter)).toBe('Hello')
    expect(truncate('', 0, formatter)).toBe('')
    expect(truncate('', 5, formatter)).toBe('')

    // 未触发截断时不应调用格式化函数
    expect(formatter).not.toHaveBeenCalled()
  })

  test(`超过截断长度时截断末尾并调用格式化函数`, () => {
    expect(truncate('Hello, world!', 8, text => `${text}...`)).toBe('Hello...')
    expect(truncate('abcdefghij', 6, text => `${text}...`)).toBe('abc...')
    expect(truncate('abcdefghij', 5, text => `${text}...`)).toBe('ab...')
    expect(truncate('abcdefghij', 4, text => `${text}...`)).toBe('a...')
    expect(truncate('abcdefghij', 3, text => `${text}...`)).toBe('...')

    // 格式化函数返回空字符串时，截断后的文本可占满长度
    expect(truncate('abcdefghij', 5, text => text)).toBe('abcde')
  })

  test(`格式化函数接收截断后的文本、已截断字数和总字数`, () => {
    const formatter = vi.fn((text: string, truncated: number, total: number) => `${text}...${truncated}/${total}`)

    expect(truncate('abcdefghij', 9, formatter)).toBe('ab...8/10')
    expect(formatter).toHaveBeenCalledWith('ab', 8, 10)
  })

  test(`格式化结果长度变化时会多次尝试最佳截断位置`, () => {
    const formatter = vi.fn((text: string, truncated: number) => `${text}(${truncated})`)

    expect(truncate('abcdefghijklmnop', 10, formatter)).toBe('abcdefg(9)')
    expect(formatter.mock.calls.map(([text]) => text)).toEqual(['abcdefghij', 'abcdefghi', 'abcdefgh', 'abcdefg'])
  })

  test(`格式化函数长度固定时从长到短尝试截断位置`, () => {
    const formatter = vi.fn((text: string) => `${text}...`)

    expect(truncate('abcdefghij', 6, formatter)).toBe('abc...')
    expect(formatter.mock.calls.map(([text]) => text)).toEqual(['abcdef', 'abcde', 'abcd', 'abc'])
  })

  test(`格式化结果仅包含后缀也可正常使用`, () => {
    expect(truncate('abcdefghij', 5, (_, truncated) => `...${truncated}`)).toBe('...5')
  })

  test(`支持自定义长度计算函数`, () => {
    // “你好世界”按 lengthOfEn 长度为 8
    expect(truncate('你好世界', 8, text => `${text}...`, { measure: lengthOfEn })).toBe('你好世界')
    expect(truncate('你好世界', 7, text => `${text}...`, { measure: lengthOfEn })).toBe('你好...')
    expect(truncate('你好世界', 4, text => `${text}...`, { measure: lengthOfEn })).toBe('...')

    const formatter = vi.fn((text: string, truncated: number, total: number) => `${text}[${truncated}/${total}]`)
    expect(truncate('你好世界', 7, formatter, { measure: lengthOfEn })).toBe('你[6/8]')
    expect(formatter).toHaveBeenCalledWith('你', 6, 8)
  })

  test(`自定义长度计算函数的极端情况`, () => {
    // 自定义长度函数认为所有文本长度均为 0
    const zeroMeasure = () => 0
    expect(truncate('abcdef', 3, text => `${text}...`, { measure: zeroMeasure })).toBe('abcdef')

    // 自定义长度函数认为每个字符长度均为 2
    const doubleMeasure = (text: string) => [...text].length * 2
    expect(truncate('abcdefghij', 10, text => `${text}...`, { measure: doubleMeasure })).toBe('ab...')
    expect(truncate('abcdefghij', 8, text => `${text}...`, { measure: doubleMeasure })).toBe('a...')
    expect(truncate('abcdefghij', 6, text => `${text}...`, { measure: doubleMeasure })).toBe('...')
  })

  test(`按 Unicode 码点截断，不会截断代理对`, () => {
    expect(truncate('😀😀😀😀', 6, text => `${text}...`)).toBe('😀...')
    expect(truncate('😀😀😀😀', 5, text => `${text}...`)).toBe('😀...')
    expect(truncate('😀😀😀😀', 2, text => `${text}...`)).toBe('😀')
  })

  test(`截断长度可为小数`, () => {
    expect(truncate('abcdefghij', 4.5, text => `${text}...`)).toBe('a...')
    expect(truncate('abcdefghij', 5.5, text => `${text}...`)).toBe('ab...')
  })

  test(`截断长度为零`, () => {
    expect(truncate('abcdefghij', 0, text => `${text}...`)).toBe('')
    expect(truncate('abcdefghij', 0, text => text)).toBe('')
  })

  test(`格式化结果超出截断长度时回退截断原文`, () => {
    // 即使截断后的文本为空，格式化结果 “...” 长度 3 仍超出截断长度 2，则忽略格式化函数直接截断原文
    expect(truncate('abcdefghij', 2, text => `${text}...`)).toBe('ab')
    expect(truncate('abcdefghij', 1, text => `${text}...`)).toBe('a')
    expect(truncate('abcdefghij', 2, () => '这是一个很长的格式化结果')).toBe('ab')
    expect(truncate('你好世界', 2, text => `${text}...`, { measure: lengthOfEn })).toBe('你')
  })

  test(`格式化函数返回非字符串时报错`, () => {
    // @ts-expect-error 测试错误传参
    expect(() => truncate('abcdefghij', 5, () => 123)).toThrow(OmnError)
    // @ts-expect-error 测试错误传参
    expect(() => truncate('abcdefghij', 5, () => null)).toThrow(OmnError)
  })

  test(`长度计算函数返回非法值时报错`, () => {
    expect(() => truncate('abcdefghij', 5, text => text, { measure: () => NaN })).toThrow(OmnError)
    expect(() => truncate('abcdefghij', 5, text => text, { measure: () => Infinity })).toThrow(OmnError)
    // @ts-expect-error 测试错误传参
    expect(() => truncate('abcdefghij', 5, text => text, { measure: () => '3' })).toThrow(OmnError)
  })

  test(`格式化函数抛出的错误会向上传递`, () => {
    const error = new Error('boom')
    expect(() =>
      truncate('abcdefghij', 5, () => {
        throw error
      })
    ).toThrow(error)
  })

  test(`长度计算函数抛出的错误会向上传递`, () => {
    const error = new Error('boom')
    expect(() =>
      truncate('abcdefghij', 5, text => text, {
        measure: () => {
          throw error
        },
      })
    ).toThrow(error)
  })

  test(`错误输入`, () => {
    // @ts-expect-error 测试错误传参
    expect(() => truncate(undefined, 5, text => text)).toThrow(OmnError)
    // @ts-expect-error 测试错误传参
    expect(() => truncate(null, 5, text => text)).toThrow(OmnError)
    // @ts-expect-error 测试错误传参
    expect(() => truncate(123, 5, text => text)).toThrow(OmnError)
    // @ts-expect-error 测试错误传参
    expect(() => truncate([], 5, text => text)).toThrow(OmnError)

    // @ts-expect-error 测试错误传参
    expect(() => truncate('abc', undefined, text => text)).toThrow(OmnError)
    // @ts-expect-error 测试错误传参
    expect(() => truncate('abc', '5', text => text)).toThrow(OmnError)
    expect(() => truncate('abc', -1, text => text)).toThrow(OmnError)
    expect(() => truncate('abc', NaN, text => text)).toThrow(OmnError)
    expect(() => truncate('abc', Infinity, text => text)).toThrow(OmnError)
    expect(() => truncate('abc', -Infinity, text => text)).toThrow(OmnError)

    // @ts-expect-error 测试错误传参
    expect(() => truncate('abc', 5)).toThrow(OmnError)
    // @ts-expect-error 测试错误传参
    expect(() => truncate('abc', 5, null)).toThrow(OmnError)
    // @ts-expect-error 测试错误传参
    expect(() => truncate('abc', 5, 'x')).toThrow(OmnError)

    // @ts-expect-error 测试错误传参
    expect(() => truncate('abc', 5, text => text, null)).toThrow(OmnError)
    // @ts-expect-error 测试错误传参
    expect(() => truncate('abc', 5, text => text, 'x')).toThrow(OmnError)
    // @ts-expect-error 测试错误传参
    expect(() => truncate('abc', 5, text => text, { measure: 'x' })).toThrow(OmnError)
    // @ts-expect-error 测试错误传参
    expect(() => truncate('abc', 5, text => text, { measure: null })).toThrow(OmnError)

    // 合法输入不报错
    expect(truncate('abc', 5, text => text, {})).toBe('abc')
    expect(truncate('abc', 5, text => text, { measure: undefined })).toBe('abc')
    expect(truncate('abc', 5, text => text, { measure: text => text.length })).toBe('abc')
  })
})
