import { describe, expect, test, vi } from 'vitest'

import { autoName, OmnError } from '../../../src'

describe(`autoName`, () => {
  test(`名称未被占用时直接返回原名称`, async () => {
    const checker = vi.fn(() => false)
    expect(await autoName('未命名', checker)).toBe('未命名')
    expect(checker).toHaveBeenCalledTimes(1)
    expect(checker).toHaveBeenCalledWith('未命名', undefined)
  })

  test(`始终返回 Promise`, async () => {
    const result = autoName('a', () => false)
    expect(result).toBeInstanceOf(Promise)
    expect(await result).toBe('a')
  })

  test(`重名时依次添加编号后缀`, async () => {
    const names = new Set(['未命名', '未命名(1)', '未命名(2)'])
    expect(await autoName('未命名', name => names.has(name))).toBe('未命名(3)')
  })

  test(`允许中间的空位被复用`, async () => {
    const names = new Set(['未命名', '未命名(2)'])
    expect(await autoName('未命名', name => names.has(name))).toBe('未命名(1)')
  })

  test(`自定义格式化函数`, async () => {
    const names = new Set(['a', 'a-1'])
    const formatter = vi.fn((input: string, index: number) => `${input}-${index}`)

    expect(await autoName('a', name => names.has(name), formatter)).toBe('a-2')
    expect(formatter.mock.calls.map(([, index]) => index)).toEqual([1, 2])
    expect(formatter).toHaveBeenLastCalledWith('a', 2)
  })

  test(`格式化函数可生成前缀`, async () => {
    const names = new Set(['a', '1-a'])
    expect(
      await autoName(
        'a',
        name => names.has(name),
        (input, index) => `${index}-${input}`
      )
    ).toBe('2-a')
  })

  test(`格式化函数可返回任意名称`, async () => {
    const names = new Set(['a', 'b'])
    expect(
      await autoName(
        'a',
        name => names.has(name),
        (_input, index) => String.fromCharCode(97 + index)
      )
    ).toBe('c')
  })

  test(`已带编号的输入仍作为原始名称处理`, async () => {
    const names = new Set(['a(1)'])
    expect(await autoName('a(1)', name => names.has(name))).toBe('a(1)(1)')
  })

  test(`支持空字符串输入`, async () => {
    const names = new Set(['', '(1)'])
    expect(await autoName('', name => names.has(name))).toBe('(2)')
  })

  test(`查询函数抛出的错误会向上传递`, async () => {
    const error = new Error('boom')
    await expect(
      autoName('a', () => {
        throw error
      })
    ).rejects.toBe(error)
  })

  test(`start 配置项指定起始编号`, async () => {
    const names = new Set(['a', 'a(10)'])
    expect(await autoName('a', name => names.has(name), undefined, { start: 10 })).toBe('a(11)')

    // 起始编号之前已占用的名称不会被复用
    expect(await autoName('a', name => names.has(name), undefined, { start: 20 })).toBe('a(20)')
    expect(await autoName('a', () => false, undefined, { start: 10 })).toBe('a')
  })

  test(`start 配置项允许为 0`, async () => {
    const names = new Set(['a', 'a(0)', 'a(1)'])
    expect(await autoName('a', name => names.has(name), undefined, { start: 0 })).toBe('a(2)')
    expect(await autoName('a', () => false, undefined, { start: 0, force: true })).toBe('a(0)')
  })

  test(`force 配置项在未重名时也强制添加编号`, async () => {
    expect(await autoName('a', () => false, undefined, { force: true })).toBe('a(1)')
    expect(await autoName('a', () => false, undefined, { force: false })).toBe('a')

    const names = new Set(['a(1)'])
    expect(await autoName('a', name => names.has(name), undefined, { force: true })).toBe('a(2)')

    expect(
      await autoName(
        'a',
        () => false,
        (input, index) => `${index}-${input}`,
        { force: true }
      )
    ).toBe('1-a')
  })

  test(`force 与 start 同时使用`, async () => {
    const names = new Set(['a(5)'])
    expect(await autoName('a', name => names.has(name), undefined, { force: true, start: 5 })).toBe('a(6)')
  })

  test(`查询函数返回已占用名称数组时跳过其中的名称`, async () => {
    const checker = vi.fn(() => ['未命名', '未命名(1)', '未命名(3)'])
    expect(await autoName('未命名', checker)).toBe('未命名(2)')
    // “未命名(1)” 被跳过，“未命名(2)” 才会再次调用查询函数
    expect(checker).toHaveBeenCalledTimes(2)
    expect(checker).toHaveBeenNthCalledWith(2, '未命名(2)', 2)
  })

  test(`查询函数返回数组时当前名称是否占用由数组是否包含决定`, async () => {
    expect(await autoName('a', () => ['a(1)', 'a(2)'])).toBe('a')

    const checker = vi.fn(() => false)
    expect(
      await autoName('a', name => {
        if (name === 'a') {
          return ['a', 'a(1)']
        }
        return checker()
      })
    ).toBe('a(2)')
    expect(checker).toHaveBeenCalledTimes(1)
  })

  test(`返回空数组表示名称未被占用`, async () => {
    expect(await autoName('a', () => [])).toBe('a')
    const names = ['a', 'a(2)']
    expect(await autoName('a', name => (names.includes(name) ? ['a'] : []))).toBe('a(1)')
  })

  test(`多次返回的已占用名称数组会累积跳过`, async () => {
    const checker = vi.fn((name: string) => {
      if (name === 'a') {
        return ['a', 'a(1)']
      }
      return ['a', 'a(2)']
    })
    expect(await autoName('a', checker)).toBe('a(3)')
    expect(checker).toHaveBeenCalledTimes(3)
    expect(checker).toHaveBeenNthCalledWith(1, 'a', undefined)
    expect(checker).toHaveBeenNthCalledWith(2, 'a(2)', 2)
    expect(checker).toHaveBeenNthCalledWith(3, 'a(3)', 3)
  })

  test(`异步查询函数返回已占用名称数组`, async () => {
    const checker = vi.fn(async () => ['a', 'b'])
    expect(await autoName('a', checker, (input, index) => `${input}-${index}`)).toBe('a-1')
    expect(checker).toHaveBeenCalledTimes(2)
  })

  test(`force 模式下也支持返回已占用名称数组`, async () => {
    const checker = vi.fn(async () => ['a(1)'])
    expect(await autoName('a', checker, undefined, { force: true })).toBe('a(2)')
    expect(checker).toHaveBeenCalledTimes(2)
    expect(checker).toHaveBeenNthCalledWith(2, 'a(2)', 2)
  })

  test(`查询函数返回数字时从该数字开始尝试编号`, async () => {
    const checker = vi.fn((name: string) => {
      if (name === '未命名') {
        return 5
      }
      return false
    })
    const formatter = vi.fn((input: string, index: number) => `${input}(${index})`)

    expect(await autoName('未命名', checker, formatter)).toBe('未命名(5)')
    expect(checker.mock.calls.map(([name]) => name)).toEqual(['未命名', '未命名(5)'])
    expect(formatter.mock.calls.map(([, index]) => index)).toEqual([5])
  })

  test(`检查候选名称时返回数字会跳过中间编号`, async () => {
    const checker = vi.fn((name: string) => {
      if (name === 'a') {
        return true
      }
      if (name === 'a(1)') {
        return 10
      }
      return false
    })
    const formatter = vi.fn((input: string, index: number) => `${input}(${index})`)

    expect(await autoName('a', checker, formatter)).toBe('a(10)')
    expect(checker.mock.calls.map(([name]) => name)).toEqual(['a', 'a(1)', 'a(10)'])
    expect(formatter.mock.calls.map(([, index]) => index)).toEqual([1, 10])
  })

  test(`返回的数字小于 start 时忽略并视为 true`, async () => {
    const checker = vi.fn((name: string) => (name === 'a' ? 3 : false))
    const formatter = vi.fn((input: string, index: number) => `${input}(${index})`)

    expect(await autoName('a', checker, formatter, { start: 5 })).toBe('a(5)')
    expect(checker.mock.calls.map(([name]) => name)).toEqual(['a', 'a(5)'])
    expect(formatter.mock.calls.map(([, index]) => index)).toEqual([5])
  })

  test(`返回的数字不大于当前检查的编号时忽略并视为 true`, async () => {
    const checker = vi.fn((name: string) => {
      if (name === 'a') {
        return true
      }
      if (name === 'a(1)') {
        return 1
      }
      if (name === 'a(2)') {
        return 0
      }
      return false
    })

    expect(await autoName('a', checker)).toBe('a(3)')
    expect(checker.mock.calls.map(([name]) => name)).toEqual(['a', 'a(1)', 'a(2)', 'a(3)'])
  })

  test(`返回的数字等于下一个编号时正常继续`, async () => {
    const checker = vi.fn((name: string) => {
      if (name === 'a') {
        return true
      }
      if (name === 'a(1)') {
        return 2
      }
      return false
    })

    expect(await autoName('a', checker)).toBe('a(2)')
  })

  test(`返回的数字不是有效编号时视为 true`, async () => {
    const invalidValues = [NaN, Infinity, -Infinity, 1.5, -1]
    for (const value of invalidValues) {
      const checker = vi.fn((name: string) => (name === 'a' ? value : false))
      expect(await autoName('a', checker)).toBe('a(1)')
      expect(checker.mock.calls.map(([name]) => name)).toEqual(['a', 'a(1)'])
    }
  })

  test(`start 配置项与返回数字同时使用`, async () => {
    const checker = vi.fn((name: string) => (name === 'a' ? 10 : false))
    expect(await autoName('a', checker, undefined, { start: 3 })).toBe('a(10)')

    const lowChecker = vi.fn((name: string) => (name === 'a' ? 0 : false))
    expect(await autoName('a', lowChecker, undefined, { start: 0, force: true })).toBe('a(0)')
  })

  test(`返回数组与返回数字可混合使用`, async () => {
    const checker = vi.fn((name: string) => {
      if (name === 'a') {
        return ['a', 'a(1)']
      }
      if (name === 'a(2)') {
        return 10
      }
      return false
    })

    expect(await autoName('a', checker)).toBe('a(10)')
    expect(checker.mock.calls.map(([name]) => name)).toEqual(['a', 'a(2)', 'a(10)'])
  })

  test(`force 模式下不检查原名称，查询函数返回数字仍然生效`, async () => {
    const checker = vi.fn((name: string) => (name === 'a(1)' ? 5 : false))
    expect(await autoName('a', checker, undefined, { force: true })).toBe('a(5)')
    expect(checker.mock.calls.map(([name]) => name)).toEqual(['a(1)', 'a(5)'])
  })

  test(`异步查询函数返回数字`, async () => {
    const checker = vi.fn(async (name: string) => {
      if (name === 'a') {
        return true
      }
      if (name === 'a(1)') {
        return 100
      }
      return false
    })

    expect(await autoName('a', checker)).toBe('a(100)')
    expect(checker.mock.calls.map(([name]) => name)).toEqual(['a', 'a(1)', 'a(100)'])
  })

  test(`异步查询函数返回数字小于 start 时视为 true`, async () => {
    const checker = vi.fn(async (name: string) => (name === 'a' ? 2 : false))
    expect(await autoName('a', checker, undefined, { start: 4 })).toBe('a(4)')
    expect(checker.mock.calls.map(([name]) => name)).toEqual(['a', 'a(4)'])
  })

  test(`异步查询函数`, async () => {
    const names = new Set(['未命名', '未命名(1)'])
    const result = await autoName('未命名', async name => names.has(name))
    expect(result).toBe('未命名(2)')

    expect(await autoName('可用', async () => false)).toBe('可用')
  })

  test(`异步格式化函数`, async () => {
    const names = new Set(['a', 'a-1'])
    const formatter = vi.fn(async (input: string, index: number) => `${input}-${index}`)

    expect(await autoName('a', name => names.has(name), formatter)).toBe('a-2')
    expect(formatter.mock.calls.map(([, index]) => index)).toEqual([1, 2])
    expect(formatter).toHaveBeenLastCalledWith('a', 2)
  })

  test(`查询函数和格式化函数均为异步`, async () => {
    const names = new Set(['a', '1-a'])
    const calls: string[] = []
    const result = await autoName(
      'a',
      async name => {
        calls.push(name)
        return names.has(name)
      },
      async (input, index) => `${index}-${input}`
    )

    expect(result).toBe('2-a')
    expect(calls).toEqual(['a', '1-a', '2-a'])
  })

  test(`支持返回 thenable 的查询与格式化函数`, async () => {
    const thenable = <T>(value: T): PromiseLike<T> => ({
      then: onFulfilled => Promise.resolve(value).then(onFulfilled),
    })

    expect(await autoName('a', name => thenable(name === 'a'))).toBe('a(1)')
    expect(
      await autoName(
        'a',
        () => false,
        (input, index) => thenable(`${input}-${index}`),
        { force: true }
      )
    ).toBe('a-1')
  })

  test(`异步查询函数支持配置项`, async () => {
    expect(await autoName('a', async () => false, undefined, { force: true })).toBe('a(1)')

    const names = new Set(['a', 'a(3)'])
    expect(await autoName('a', async name => names.has(name), undefined, { start: 3 })).toBe('a(4)')

    expect(await autoName('a', async () => false, undefined, { force: true, start: 2 })).toBe('a(2)')
  })

  test(`同步查询返回 Promise 时函数也变为异步`, async () => {
    let called = 0
    const result = autoName('a', name => {
      called += 1
      return Promise.resolve(name === 'a' || name === 'a(1)')
    })

    expect(result).toBeInstanceOf(Promise)
    expect(await result).toBe('a(2)')
    expect(called).toBe(3)
  })

  test(`异步查询被拒绝时错误会向上传递`, async () => {
    const error = new Error('boom')
    await expect(
      autoName('a', async () => {
        throw error
      })
    ).rejects.toBe(error)
  })

  test(`格式化函数抛出的错误会向上传递`, async () => {
    const error = new Error('boom')
    await expect(
      autoName(
        'a',
        () => true,
        async () => {
          throw error
        }
      )
    ).rejects.toBe(error)
  })

  test(`格式化函数未返回字符串时报错`, async () => {
    await expect(
      autoName(
        'a',
        () => true,
        // @ts-expect-error 测试错误传参
        () => 123
      )
    ).rejects.toThrow(OmnError)

    await expect(
      autoName(
        'a',
        async () => true,
        // @ts-expect-error 测试错误传参
        async () => 123
      )
    ).rejects.toThrow(OmnError)
  })

  test(`查询函数第二个参数为当前已添加的序号`, async () => {
    const names = new Set(['a', 'a(1)', 'a(2)'])
    const checker = vi.fn((name: string) => names.has(name))

    expect(await autoName('a', checker)).toBe('a(3)')
    expect(checker.mock.calls).toEqual([
      ['a', undefined],
      ['a(1)', 1],
      ['a(2)', 2],
      ['a(3)', 3],
    ])
  })

  test(`force 模式下查询函数的第二个参数`, async () => {
    const checker = vi.fn((name: string) => name === 'a(1)')
    await expect(autoName('a', checker, undefined, { force: true })).resolves.toBe('a(2)')
    expect(checker.mock.calls).toEqual([
      ['a(1)', 1],
      ['a(2)', 2],
    ])
  })

  test(`start 配置项影响查询函数的第二个参数`, async () => {
    const checker = vi.fn((name: string) => name === 'a' || name === 'a(10)')
    await expect(autoName('a', checker, undefined, { start: 10 })).resolves.toBe('a(11)')
    expect(checker.mock.calls).toEqual([
      ['a', undefined],
      ['a(10)', 10],
      ['a(11)', 11],
    ])
  })

  test(`查询函数返回数字跳过编号时第二个参数同步更新`, async () => {
    const checker = vi.fn((name: string, index?: number) => {
      if (name === 'a') {
        return true
      }
      if (name === 'a(1)') {
        return 10
      }
      return index === 10 ? false : true
    })

    expect(await autoName('a', checker)).toBe('a(10)')
    expect(checker.mock.calls).toEqual([
      ['a', undefined],
      ['a(1)', 1],
      ['a(10)', 10],
    ])
  })

  test(`被跳过的名称不会调用查询函数，第二个参数也不受影响`, async () => {
    const checker = vi.fn((name: string) => {
      if (name === 'a') {
        return ['a', 'a(1)']
      }
      return false
    })
    expect(await autoName('a', checker)).toBe('a(2)')
    expect(checker.mock.calls).toEqual([
      ['a', undefined],
      ['a(2)', 2],
    ])
  })

  test(`异步查询函数同样接收第二个参数`, async () => {
    const checker = vi.fn(async (name: string, index?: number) => {
      return index === undefined || index < 2
    })
    expect(await autoName('a', checker)).toBe('a(2)')
    expect(checker.mock.calls).toEqual([
      ['a', undefined],
      ['a(1)', 1],
      ['a(2)', 2],
    ])
  })

  test(`格式化函数第一个参数为原始输入，第二个参数为当前编号`, async () => {
    const names = new Set(['a', 'a-1'])
    const formatter = vi.fn((input: string, index: number) => `${input}-${index}`)

    expect(await autoName('a', name => names.has(name), formatter)).toBe('a-2')
    expect(formatter.mock.calls).toEqual([
      ['a', 1],
      ['a', 2],
    ])
  })

  test(`格式化函数按 input、index 顺序接收参数`, async () => {
    const formatter = vi.fn((input: string, index: number) => `${input}-${index}`)
    expect(await autoName('abc', () => false, formatter, { force: true })).toBe('abc-1')
    expect(formatter).toHaveBeenCalledWith('abc', 1)
  })

  test(`错误输入`, async () => {
    // @ts-expect-error 测试错误传参
    await expect(autoName()).rejects.toThrow(OmnError)
    // @ts-expect-error 测试错误传参
    await expect(autoName(undefined, () => false)).rejects.toThrow(OmnError)
    // @ts-expect-error 测试错误传参
    await expect(autoName(null, () => false)).rejects.toThrow(OmnError)
    // @ts-expect-error 测试错误传参
    await expect(autoName(123, () => false)).rejects.toThrow(OmnError)
    // @ts-expect-error 测试错误传参
    await expect(autoName('a')).rejects.toThrow(OmnError)
    // @ts-expect-error 测试错误传参
    await expect(autoName('a', null)).rejects.toThrow(OmnError)
    // @ts-expect-error 测试错误传参
    await expect(autoName('a', () => false, 'x')).rejects.toThrow(OmnError)
    // @ts-expect-error 测试错误传参
    await expect(autoName('a', () => false, undefined, null)).rejects.toThrow(OmnError)
    // @ts-expect-error 测试错误传参
    await expect(autoName('a', () => false, undefined, 'x')).rejects.toThrow(OmnError)
    await expect(autoName('a', () => false, undefined, { start: -1 })).rejects.toThrow(OmnError)
    await expect(autoName('a', () => false, undefined, { start: 1.5 })).rejects.toThrow(OmnError)
    await expect(autoName('a', () => false, undefined, { start: NaN })).rejects.toThrow(OmnError)
    await expect(autoName('a', () => false, undefined, { start: Infinity })).rejects.toThrow(OmnError)
    // @ts-expect-error 测试错误传参
    await expect(autoName('a', () => false, undefined, { start: '1' })).rejects.toThrow(OmnError)
    // @ts-expect-error 测试错误传参
    await expect(autoName('a', () => false, undefined, { force: 'true' })).rejects.toThrow(OmnError)
    // @ts-expect-error 测试错误传参
    await expect(autoName('a', () => false, undefined, { force: 1 })).rejects.toThrow(OmnError)
    await expect(autoName('a', () => false)).resolves.toBe('a')
    await expect(autoName('a', () => false, undefined, {})).resolves.toBe('a')
    await expect(autoName('a', () => false, undefined, { start: 0 })).resolves.toBe('a')
    await expect(autoName('a', () => false, undefined, { force: true })).resolves.toBe('a(1)')
  })
})
