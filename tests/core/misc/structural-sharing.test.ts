import { describe, expect, test, vi } from 'vitest'

import { OmnError, structuralSharing } from '../../../src'

const isEqual = (a: unknown, b: unknown): boolean => {
  if (a instanceof Date && b instanceof Date) {
    return a.getTime() === b.getTime()
  }

  return a === b
}

describe(`structuralSharing`, () => {
  test(`新旧值严格相等时返回旧值`, () => {
    const target = { a: 1 }
    expect(structuralSharing(target, target)).toBe(target)
    expect(structuralSharing(1, 1)).toBe(1)
    expect(structuralSharing('1', '1')).toBe('1')
    expect(structuralSharing(true, true)).toBe(true)
    expect(structuralSharing(false, false)).toBe(false)
    expect(structuralSharing(null, null)).toBeNull()
    expect(structuralSharing(undefined, undefined)).toBeUndefined()
  })

  test(`原始值不相等时返回新值`, () => {
    const date1 = new Date()
    const date2 = new Date()

    expect(structuralSharing(1, 0)).toBe(0)
    expect(structuralSharing(1, 2)).toBe(2)
    expect(structuralSharing('1', '2')).toBe('2')
    expect(structuralSharing(true, false)).toBe(false)
    expect(structuralSharing(false, true)).toBe(true)
    expect(structuralSharing(date1, date2)).toBe(date2)
  })

  test(`新旧值类型不一致时返回新值`, () => {
    const array = [1]
    const object = { a: 'a' }

    expect(structuralSharing(0, undefined)).toBeUndefined()
    expect(structuralSharing(undefined, 0)).toBe(0)
    expect(structuralSharing(2, undefined)).toBeUndefined()
    expect(structuralSharing(undefined, 2)).toBe(2)
    expect(structuralSharing(undefined, null)).toBeNull()
    expect(structuralSharing(null, undefined)).toBeUndefined()
    expect(structuralSharing({}, undefined)).toBeUndefined()
    expect(structuralSharing([], undefined)).toBeUndefined()
    expect(structuralSharing(array, object)).toBe(object)
    expect(structuralSharing(object, array)).toBe(array)
  })

  test(`旧数据为 undefined 时返回新数据`, () => {
    const next = { a: 1 }

    expect(structuralSharing(undefined, next)).toBe(next)
    expect(structuralSharing(undefined, undefined)).toBeUndefined()
    expect(structuralSharing(undefined, 1)).toBe(1)
    expect(structuralSharing(undefined, null)).toBeNull()
  })

  test(`数组内容相等时返回旧数组`, () => {
    const prev = [1, 2]
    const next = [1, 2]
    expect(structuralSharing(prev, next)).toBe(prev)

    const emptyPrev: any[] = []
    expect(structuralSharing(emptyPrev, [])).toBe(emptyPrev)
  })

  test(`新数组为旧数组的子集时返回新拷贝`, () => {
    const prev = [1, 2, 3]
    const next = [1, 2]
    const result = structuralSharing(prev, next)

    expect(result).toStrictEqual(next)
    expect(result).not.toBe(prev)
    expect(result).not.toBe(next)
  })

  test(`新数组为旧数组的超集时返回新拷贝`, () => {
    const prev = [1, 2]
    const next = [1, 2, 3]
    const result = structuralSharing(prev, next)

    expect(result).toStrictEqual(next)
    expect(result).not.toBe(prev)
    expect(result).not.toBe(next)
  })

  test(`对象内容相等时返回旧对象`, () => {
    const prev = {}
    const next = {}
    expect(structuralSharing(prev, next)).toBe(prev)

    const prevObject = { a: 'a' }
    const nextObject = { a: 'a' }
    expect(structuralSharing(prevObject, nextObject)).toBe(prevObject)
  })

  test(`对象中仅替换发生变化的值`, () => {
    const prev = { a: { b: 'b' }, c: 'c' }
    const next = { a: { b: 'b' }, c: 'd' }
    const result = structuralSharing(prev, next)

    expect(result).toStrictEqual(next)
    expect(result).not.toBe(prev)
    expect(result).not.toBe(next)
    expect(result.a).toBe(prev.a)
    expect(result.c).toBe(next.c)
  })

  test(`数组中仅替换发生变化的值`, () => {
    const prev = [1, { a: 'a' }, { b: { b: 'b' } }, [1]] as const
    const next = [1, { a: 'a' }, { b: { b: 'c' } }, [1]] as const
    const result = structuralSharing(prev, next)

    expect(result).toStrictEqual(next)
    expect(result).not.toBe(prev)
    expect(result).not.toBe(next)
    expect(result[0]).toBe(prev[0])
    expect(result[1]).toBe(prev[1])
    expect(result[2]).not.toBe(next[2])
    expect(result[2].b.b).toBe(next[2].b.b)
    expect(result[3]).toBe(prev[3])
  })

  test(`对象数组为子集时复用已有元素`, () => {
    const prev = [{ a: 'a' }, { b: 'b' }, { c: 'c' }]
    const next = [{ a: 'a' }, { b: 'b' }]
    const result = structuralSharing(prev, next)

    expect(result).toStrictEqual(next)
    expect(result).not.toBe(prev)
    expect(result).not.toBe(next)
    expect(result[0]).toBe(prev[0])
    expect(result[1]).toBe(prev[1])
    expect(result[2]).toBeUndefined()
  })

  test(`对象数组为超集时复用已有元素`, () => {
    const prev = [{ a: 'a' }, { b: 'b' }]
    const next = [{ a: 'a' }, { b: 'b' }, { c: 'c' }]
    const result = structuralSharing(prev, next)

    expect(result).toStrictEqual(next)
    expect(result).not.toBe(prev)
    expect(result).not.toBe(next)
    expect(result[0]).toBe(prev[0])
    expect(result[1]).toBe(prev[1])
    expect(result[2]).toBe(next[2])
  })

  test(`非普通对象不递归共享，直接采用新值`, () => {
    const prev = [{ a: 'a' }, { b: 'b' }, { c: 'c' }, 1]
    const next = [{ a: 'a' }, new Map(), { c: 'c' }, 2]
    const result = structuralSharing(prev, next)

    expect(result).not.toBe(prev)
    expect(result).not.toBe(next)
    expect(result[0]).toBe(prev[0])
    expect(result[1]).toBe(next[1])
    expect(result[2]).toBe(prev[2])
    expect(result[3]).toBe(next[3])
  })

  test(`引用相同的非普通对象视为相等`, () => {
    const map = new Map()
    const prev = [map, [1]]
    const next = [map, [1]]
    const result = structuralSharing(prev, next)

    expect(result).toBe(prev)
  })

  test(`引用不同的非普通对象不会被共享`, () => {
    const map1 = new Map()
    const map2 = new Map()
    const prev = [map1, [1]]
    const next = [map2, [1]]
    const result = structuralSharing(prev, next)

    expect(result).not.toBe(prev)
    expect(result).not.toBe(next)
    expect(result[0]).toBe(next[0])
    expect(result[1]).toBe(prev[1])
  })

  test(`带额外属性的数组不会按数组处理`, () => {
    const prev = Object.assign([1, 2], { a: { b: 'b' }, c: 'c' })
    const next = Object.assign([1, 2], { a: { b: 'b' }, c: 'c' })

    expect(structuralSharing(prev, next)).toBe(next)
  })

  test(`嵌套值变化时会替换所有父级对象`, () => {
    const prev = {
      todo: { id: '1', meta: { createdAt: 0 }, state: { done: false } },
      otherTodo: { id: '2', meta: { createdAt: 0 }, state: { done: true } },
    }
    const next = {
      todo: { id: '1', meta: { createdAt: 0 }, state: { done: true } },
      otherTodo: { id: '2', meta: { createdAt: 0 }, state: { done: true } },
    }
    const result = structuralSharing(prev, next)

    expect(result).toStrictEqual(next)
    expect(result).not.toBe(prev)
    expect(result).not.toBe(next)
    expect(result.todo).not.toBe(prev.todo)
    expect(result.todo).not.toBe(next.todo)
    expect(result.todo.id).toBe(next.todo.id)
    expect(result.todo.meta).toBe(prev.todo.meta)
    expect(result.todo.state).not.toBe(next.todo.state)
    expect(result.todo.state.done).toBe(next.todo.state.done)
    expect(result.otherTodo).toBe(prev.otherTodo)
  })

  test(`数组中嵌套值变化时会替换所有父级数组`, () => {
    const prev = {
      todos: [
        { id: '1', meta: { createdAt: 0 }, state: { done: false } },
        { id: '2', meta: { createdAt: 0 }, state: { done: true } },
      ],
    }
    const next = {
      todos: [
        { id: '1', meta: { createdAt: 0 }, state: { done: true } },
        { id: '2', meta: { createdAt: 0 }, state: { done: true } },
      ],
    }
    const result = structuralSharing(prev, next)

    expect(result).toStrictEqual(next)
    expect(result).not.toBe(prev)
    expect(result).not.toBe(next)
    expect(result.todos).not.toBe(prev.todos)
    expect(result.todos).not.toBe(next.todos)
    expect(result.todos[0]).not.toBe(prev.todos[0])
    expect(result.todos[0]).not.toBe(next.todos[0])
    expect(result.todos[0]?.id).toBe(next.todos[0]?.id)
    expect(result.todos[0]?.meta).toBe(prev.todos[0]?.meta)
    expect(result.todos[0]?.state).not.toBe(next.todos[0]?.state)
    expect(result.todos[0]?.state.done).toBe(next.todos[0]?.state.done)
    expect(result.todos[1]).toBe(prev.todos[1])
  })

  test(`对象属性数量相同但存在 undefined 属性时正确替换`, () => {
    const prev = { a: 2, c: 123 }
    const next = { a: 2, b: undefined }
    const result = structuralSharing(prev, next)

    expect(result).toStrictEqual(next)
  })

  test(`包含 undefined 的数据可以共享`, () => {
    const current = [{ data: undefined, foo: true }]
    expect(structuralSharing(current, [{ data: undefined, foo: true }])).toBe(current)

    const currentArray = [undefined]
    expect(structuralSharing(currentArray, [undefined])).toBe(currentArray)

    const currentWithUndefined = [{ foo: 1 }, undefined]
    expect(structuralSharing(currentWithUndefined, [{ foo: 1 }, undefined])).toBe(currentWithUndefined)
  })

  test(`递归深度超过限制后不再共享`, () => {
    const nest = (depth: number, leaf: number) => {
      let value: any = { leaf }
      for (let i = 0; i < depth; i++) {
        value = { child: value }
      }
      return value
    }

    const prev = nest(502, 1)
    const next = nest(502, 2)
    const result = structuralSharing(prev, next)

    let resultNode = result as any
    let nextNode: any = next
    for (let i = 0; i < 502; i++) {
      resultNode = resultNode.child
      nextNode = nextNode.child
    }

    expect(resultNode).toBe(nextNode)
  })

  test(`不会修改输入数据`, () => {
    const prev = Object.freeze({ a: Object.freeze({ b: 1 }), c: 1 })
    const next = Object.freeze({ a: Object.freeze({ b: 1 }), c: 2 })
    const result = structuralSharing(prev, next)

    expect(result).toEqual({ a: { b: 1 }, c: 2 })
    expect(result.a).toBe(prev.a)
  })

  test(`默认比较下 Date 对象无法被共享`, () => {
    const prev = { id: 1, createdAt: new Date('2026-01-01T00:00:00.000Z') }
    const next = { id: 1, createdAt: new Date('2026-01-01T00:00:00.000Z') }
    const result = structuralSharing(prev, next)

    expect(result).not.toBe(prev)
    expect(result).toStrictEqual(next)
    expect(result.createdAt).toBe(next.createdAt)
  })

  test(`自定义 isEqual 可让 Date 值相等的对象复用旧值`, () => {
    const prev = { id: 1, createdAt: new Date('2026-01-01T00:00:00.000Z') }
    const next = { id: 1, createdAt: new Date('2026-01-01T00:00:00.000Z') }
    const result = structuralSharing(prev, next, { isEqual })

    expect(result).toBe(prev)
    expect(result.createdAt).toBe(prev.createdAt)
  })

  test(`Date 值不相等时仍会采用新值`, () => {
    const prev = { id: 1, createdAt: new Date('2026-01-01T00:00:00.000Z') }
    const next = { id: 1, createdAt: new Date('2026-01-02T00:00:00.000Z') }
    const result = structuralSharing(prev, next, { isEqual })

    expect(result).not.toBe(prev)
    expect(result).not.toBe(next)
    expect(result.createdAt).toBe(next.createdAt)
  })

  test(`Date 值相等但其他字段变化时，仅复用相等的 Date 字段`, () => {
    const prev = { id: 1, createdAt: new Date('2026-01-01T00:00:00.000Z'), name: 'Ada' }
    const next = { id: 1, createdAt: new Date('2026-01-01T00:00:00.000Z'), name: 'Grace' }
    const result = structuralSharing(prev, next, { isEqual })

    expect(result).not.toBe(prev)
    expect(result).not.toBe(next)
    expect(result.createdAt).toBe(prev.createdAt)
    expect(result.name).toBe('Grace')
  })

  test(`顶层 Date 对象会调用自定义 isEqual`, () => {
    const date1 = new Date('2026-01-01')
    const date2 = new Date('2026-01-01')

    expect(structuralSharing(date1, date2, { isEqual })).toBe(date1)
    expect(structuralSharing(date1, new Date('2026-01-02'), { isEqual })).not.toBe(date1)
  })

  test(`数组中的 Date 也会应用自定义 isEqual`, () => {
    const prev = { dates: [new Date('2026-01-01'), new Date('2026-01-02')] }
    const next = { dates: [new Date('2026-01-01'), new Date('2026-01-02')] }

    expect(structuralSharing(prev, next, { isEqual })).toBe(prev)
  })

  test(`自定义 isEqual 可用于 Map 等对象`, () => {
    const mapIsEqual = (a: unknown, b: unknown): boolean => {
      if (a instanceof Map && b instanceof Map) {
        return a.size === b.size && [...a.entries()].every(([key, value]) => b.get(key) === value)
      }
      if (a instanceof Set && b instanceof Set) {
        return a.size === b.size && [...a].every(value => b.has(value))
      }

      return a === b
    }

    const prev = { tags: new Map([['a', 1]]), ids: new Set([1, 2]) }
    const next = { tags: new Map([['a', 1]]), ids: new Set([1, 2]) }

    expect(structuralSharing(prev, next, { isEqual: mapIsEqual })).toBe(prev)
  })

  test(`自定义 isEqual 可处理 NaN 等特殊值`, () => {
    const prev = { value: NaN }
    const next = { value: NaN }

    expect(structuralSharing(prev, next)).not.toBe(prev)
    expect(structuralSharing(prev, next, { isEqual: Object.is })).toBe(prev)
  })

  test(`isEqual 的第一个参数为旧值，第二个参数为新值`, () => {
    const calls: Array<[unknown, unknown]> = []
    const spyIsEqual = (a: unknown, b: unknown): boolean => {
      calls.push([a, b])
      return a === b
    }

    const prev = { a: 1 }
    const next = { a: 2 }
    structuralSharing(prev, next, { isEqual: spyIsEqual })

    expect(calls[0]).toEqual([prev, next])
    expect(calls).toContainEqual([1, 2])
  })

  test(`isEqual 返回 true 时直接复用旧值，不再继续递归`, () => {
    const isEqualSpy = vi.fn(() => true)
    const prev = { a: { b: 1 } }
    const next = { a: { b: 2 } }
    const result = structuralSharing(prev, next, { isEqual: isEqualSpy })

    expect(result).toBe(prev)
    expect(isEqualSpy).toHaveBeenCalledTimes(1)
    expect(isEqualSpy).toHaveBeenCalledWith(prev, next)
  })

  test(`配置项可为空对象或未提供 isEqual`, () => {
    const prev = { a: 1 }
    const next = { a: 1 }

    expect(structuralSharing(prev, next, {})).toBe(prev)
    expect(structuralSharing(prev, next, { isEqual: undefined })).toBe(prev)
    expect(structuralSharing(prev, next, { isEqual: Object.is })).toBe(prev)
  })

  test(`错误的配置项输入`, () => {
    // @ts-expect-error 测试错误传参
    expect(() => structuralSharing({}, {}, null)).toThrow(OmnError)
    // @ts-expect-error 测试错误传参
    expect(() => structuralSharing({}, {}, '')).toThrow(OmnError)
    // @ts-expect-error 测试错误传参
    expect(() => structuralSharing({}, {}, [])).toThrow(OmnError)
    // @ts-expect-error 测试错误传参
    expect(() => structuralSharing({}, {}, new Date())).toThrow(OmnError)
    // @ts-expect-error 测试错误传参
    expect(() => structuralSharing({}, {}, { isEqual: 'fn' })).toThrow(OmnError)
    // @ts-expect-error 测试错误传参
    expect(() => structuralSharing({}, {}, { isEqual: 1 })).toThrow(OmnError)
    // @ts-expect-error 测试错误传参
    expect(() => structuralSharing({}, {}, { isEqual: null })).toThrow(OmnError)
  })
})
