import { isFileLike, isRecord } from './_form-data-helpers'

/**
 * 判断输入对象中是否包含文件
 *
 * 会递归检查数组和普通对象中的嵌套字段，任意位置发现文件对象（`File` 或 `Blob`）即返回 `true`。对于 `Date`、`Map`、`Set` 等非普通对象不会被递归检查。
 *
 * 可用于在 `toFormData()` 之前，预先判断对象是否需要序列化传输。
 *
 * @param input 任意输入
 * @returns 输入中是否包含文件
 * @see toFormData
 * @example
 * isContainsFile({ name: 'Ada', avatar: new File([''], 'avatar.png') })
 * // → true
 *
 * isContainsFile({ name: 'Ada', tags: ['math', 'code'] })
 * // → false
 */
export function isContainsFile(input: any): boolean {
  if (isFileLike(input)) {
    return true
  }
  if (typeof input !== 'object' || input === null) {
    return false
  }

  if (Array.isArray(input)) {
    for (const value of input) {
      if (isContainsFile(value)) {
        return true
      }
    }
    return false
  }

  if (!isRecord(input)) {
    return false
  }
  for (const value of Object.values(input)) {
    if (isContainsFile(value)) {
      return true
    }
  }

  return false
}
