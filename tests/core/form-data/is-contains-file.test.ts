import { describe, expect, test } from 'vitest'

import { isContainsFile } from '../../../src'

describe(`isContainsFile`, () => {
  test(`输入本身是 File 或 Blob`, () => {
    expect(isContainsFile(new File(['contents'], 'notes.txt', { type: 'text/plain' }))).toBe(true)
    expect(isContainsFile(new Blob(['contents']))).toBe(true)
  })

  test(`基本类型和空值`, () => {
    expect(isContainsFile(undefined)).toBe(false)
    expect(isContainsFile(null)).toBe(false)
    expect(isContainsFile(0)).toBe(false)
    expect(isContainsFile('File')).toBe(false)
    expect(isContainsFile(true)).toBe(false)
    expect(isContainsFile(() => undefined)).toBe(false)
  })

  test(`包含文件的普通对象和数组`, () => {
    const file = new File(['contents'], 'notes.txt', { type: 'text/plain' })
    const blob = new Blob(['contents'])

    expect(isContainsFile({ attachment: file })).toBe(true)
    expect(isContainsFile({ nested: { deep: blob } })).toBe(true)
    expect(isContainsFile([1, 'a', file])).toBe(true)
    expect(isContainsFile([{ nested: [{ preview: blob }] }])).toBe(true)
  })

  test(`不包含文件的对象和数组`, () => {
    expect(isContainsFile({})).toBe(false)
    expect(isContainsFile([])).toBe(false)
    expect(isContainsFile({ name: 'Ada', tags: ['math', 'code'], user: { age: 36 } })).toBe(false)
    expect(isContainsFile({ nested: { value: undefined, empty: null } })).toBe(false)
  })

  test(`不递归检查非普通对象`, () => {
    const file = new File(['contents'], 'notes.txt', { type: 'text/plain' })

    class Holder {
      file = file
    }

    expect(isContainsFile(new Date())).toBe(false)
    expect(isContainsFile(new Map([['file', file]]))).toBe(false)
    expect(isContainsFile(new Set([file]))).toBe(false)
    expect(isContainsFile(new Holder())).toBe(false)
    expect(isContainsFile({ createdAt: new Date(), holder: new Holder() })).toBe(false)
  })
})
