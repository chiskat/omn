import { OmnError } from '../../shared/omn-error'

/**
 * 截断时用于生成最终文本的格式化函数
 *
 * @example
 * truncate(input, 1000, (text, truncated) => `${text}... (已省略 ${truncated} 个字符)`)
 */
export type TruncateFormatter = (
  /** 截断后的文本 */
  text: string,

  /** 已截断的字数 */
  truncated: number,

  /** 原始输入的总字数 */
  total: number
) => string

export interface TruncateOptions {
  /** 自定义长度计算函数，默认使用 `text.length` */
  measure?: (
    /** 待计算长度的文本 */
    text: string
  ) => number
}

const defaultMeasure = (text: string): number => text.length

/**
 * 将字符串截断到指定长度，超出时使用给定的函数生成省略提示
 *
 * 无需截断时按原样返回。因为省略提示语长度不确定，截断操作可能会重复尝试多次。此函数只能确保输出不超过给定长度限制，不确保长度正好相等，也不确保提示语一定能完整输出。
 *
 * @param input 字符串输入
 * @param length 截断长度，必须为非负有限数字
 * @param formatter 格式化函数
 * @param options 可选的配置项
 * @returns 截断后的字符串
 * @example
 * truncate('Hello, world!', 8, (text, truncated) => `${text}...`)
 * // → 'Hello...'
 *
 * truncate(
 *   '这是一段很长的文本内容，需要被截断显示',
 *   18,
 *   (text, truncated) => `${text}... (已省略 ${truncated} 个字符)`
 * )
 * // → '这是... (已省略 17 个字符)'
 */
export function truncate(
  input: string,
  length: number,
  formatter: TruncateFormatter,
  options?: TruncateOptions
): string {
  if (typeof input !== 'string') {
    throw new OmnError(truncate.name, '参数 "input" 仅支持字符串。')
  } else if (typeof length !== 'number' || !Number.isFinite(length) || length < 0) {
    throw new OmnError(truncate.name, '参数 "length" 仅支持非负有限数字。')
  } else if (typeof formatter !== 'function') {
    throw new OmnError(truncate.name, '参数 "formatter" 仅支持函数。')
  } else if (options !== undefined && (typeof options !== 'object' || options === null)) {
    throw new OmnError(truncate.name, '配置项参数仅支持对象输入。')
  } else if (options?.measure !== undefined && typeof options.measure !== 'function') {
    throw new OmnError(truncate.name, '配置项 "measure" 仅支持函数。')
  }

  const measure = options?.measure ?? defaultMeasure

  const getLength = (text: string): number => {
    const value = measure(text)
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new OmnError(truncate.name, '长度计算函数必须返回有限数字。')
    }
    return value
  }

  const total = getLength(input)
  if (total <= length) {
    return input
  }

  const callFormatter = (text: string, truncated: number): string => {
    const value = formatter(text, truncated, total)
    if (typeof value !== 'string') {
      throw new OmnError(truncate.name, '格式化函数必须返回字符串。')
    }
    return value
  }

  const sliceToLength = (text: string): string => {
    const textChars = [...text]
    let low = 0
    let high = textChars.length
    let best = 0
    while (low <= high) {
      const mid = Math.floor((low + high) / 2)
      const prefix = textChars.slice(0, mid).join('')
      if (getLength(prefix) <= length) {
        best = mid
        low = mid + 1
      } else {
        high = mid - 1
      }
    }
    return textChars.slice(0, best).join('')
  }

  const chars = [...input]

  // 先通过二分查找找到长度不超过截断长度的最长前缀，再从长到短尝试格式化
  let low = 0
  let high = chars.length - 1
  let maxPrefix = 0
  while (low <= high) {
    const mid = Math.floor((low + high) / 2)
    const prefix = chars.slice(0, mid).join('')
    if (getLength(prefix) <= length) {
      maxPrefix = mid
      low = mid + 1
    } else {
      high = mid - 1
    }
  }

  for (let count = maxPrefix; count >= 0; --count) {
    const prefix = chars.slice(0, count).join('')
    const truncated = total - getLength(prefix)
    const formatted = callFormatter(prefix, truncated)
    if (getLength(formatted) <= length) {
      return formatted
    }
  }

  // 即使截断后的文本为空，格式化结果仍超出长度，则忽略格式化函数，直接截断原文
  return sliceToLength(input)
}
