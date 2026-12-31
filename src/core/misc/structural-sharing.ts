import { isPlainObject } from 'lodash-es'

import { OmnError } from '../../shared/omn-error'

export interface StructuralSharingOptions {
  /**
   * 自定义等值比较函数，用于替代默认的严格全等比较 `===`
   *
   * 返回 `true` 时视为两个值相等，将直接复用旧值；返回 `false` 时按默认的结构共享逻辑继续处理。
   *
   * @example
   * const isEqual = (a: unknown, b: unknown) => {
   *   if (a instanceof Date && b instanceof Date) {
   *     return a.getTime() === b.getTime()
   *   }
   *
   *   return a === b
   * }
   */
  isEqual?: (
    /** 旧值 */
    a: unknown,

    /** 新值 */
    b: unknown
  ) => boolean
}

/**
 * 实现 TanStack Query 的结构化共享逻辑
 *
 * 提取自 `@tanstack/query-core` 的 `replaceEqualDeep`：新旧数据深度相等时返回旧数据，否则返回新数据，并尽可能复用旧数据中相等的部分。
 *
 * 与默认实现不同的是，可通过配置项 `isEqual` 覆写等值比较函数。默认实现使用严格全等比较 `===`，这会导致 `Date`、`Map`、`Set` 等对象每次都被视为不相等；配合 SuperJSON、Prisma 等工具时，可自定义比较函数让这些对象的引用保持稳定。
 *
 * @template T 数据类型
 * @param prevData 上一次的数据
 * @param newData 新的数据
 * @param options 可选的配置参数
 * @returns 与新数据深度相等时返回旧数据，否则返回复用旧数据中相等部分的新数据
 * @example
 * const isEqual = (a: unknown, b: unknown) => {
 *   if (a instanceof Date && b instanceof Date) {
 *     return a.getTime() === b.getTime()
 *   }
 *
 *   return a === b
 * }
 *
 * // 作为 React Query 的 structuralSharing 配置项
 * const queryClient = new QueryClient({
 *   defaultOptions: {
 *     queries: {
 *       structuralSharing: (oldData, newData) =>
 *         structuralSharing(oldData, newData, { isEqual }),
 *     },
 *   },
 * })
 *
 * // 默认比较下，Date 值相同也会被视为不相等
 * const prev = { id: 1, createdAt: new Date('2026-01-01') }
 * const next = { id: 1, createdAt: new Date('2026-01-01') }
 * structuralSharing(prev, next) === prev // → false
 *
 * // 使用自定义比较函数后，可复用旧对象
 * structuralSharing(prev, next, { isEqual }) === prev // → true
 */
export function structuralSharing<T>(prevData: unknown, newData: T, options?: StructuralSharingOptions): T {
  if (options !== undefined && !isPlainObject(options)) {
    throw new OmnError(structuralSharing.name, '配置项参数仅支持对象输入。')
  } else if (options?.isEqual !== undefined && typeof options.isEqual !== 'function') {
    throw new OmnError(structuralSharing.name, '配置项 "isEqual" 仅支持函数类型。')
  }

  const isEqual = options?.isEqual ?? ((a: unknown, b: unknown) => a === b)

  function recursion(prevValue: any, newValue: any, depth: number): any {
    if (isEqual(prevValue, newValue)) {
      return prevValue
    }

    if (depth > 500) {
      return newValue
    }

    const array = isPlainArray(prevValue) && isPlainArray(newValue)

    if (!array && !(isPlainObject(prevValue) && isPlainObject(newValue))) {
      return newValue
    }

    const prevItems = array ? prevValue : Object.keys(prevValue)
    const prevSize = prevItems.length
    const newItems = array ? newValue : Object.keys(newValue)
    const newSize = newItems.length
    const copy: any = array ? new Array(newSize) : {}

    let equalItems = 0

    for (let idx = 0; idx < newSize; ++idx) {
      const key: any = array ? idx : newItems[idx]
      const prevItem = prevValue[key]
      const newItem = newValue[key]

      if (isEqual(prevItem, newItem)) {
        copy[key] = prevItem
        if (array ? idx < prevSize : hasOwn.call(prevValue, key)) {
          equalItems++
        }
        continue
      }

      if (prevItem === null || newItem === null || typeof prevItem !== 'object' || typeof newItem !== 'object') {
        copy[key] = newItem
        continue
      }

      const value = recursion(prevItem, newItem, depth + 1)
      copy[key] = value
      if (value === prevItem) {
        equalItems++
      }
    }

    return prevSize === newSize && equalItems === prevSize ? prevValue : copy
  }

  return recursion(prevData, newData, 0)
}

const hasOwn = Object.prototype.hasOwnProperty

function isPlainArray(input: unknown): input is Array<unknown> {
  return Array.isArray(input) && input.length === Object.keys(input).length
}
