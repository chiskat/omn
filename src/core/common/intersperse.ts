import { OmnError } from '../../shared/omn-error'

export interface IntersperseOptions {
  /**
   * 当插入元素为 `undefined` 时是否跳过该插入位置
   *
   * 默认 `true`，即跳过插入；设为 `false` 时不允许跳过，仍然插入 `undefined`。
   */
  canSkip?: boolean
}

export interface IntersperseSeparatorContext<T> {
  /** 当前插入位置前一个元素值 */
  prev: T

  /** 当前插入位置后一个元素值 */
  next: T

  /** 若当前插入元素成功插入，它在结果数组中的新索引号 */
  newIndex: number
}

/**
 * 函数形式的分隔符，会在每两个相邻元素之间调用，返回值作为该位置的插入元素
 *
 * @template T 数组元素的类型
 * @template S 插入元素的类型
 * @example
 * intersperse(['a', 'b', 'c'], (index, { prev, next }) => `${prev}-${next}@${index}`)
 * // → ['a', 'a-b@0', 'b', 'b-c@1', 'c']
 */
export type IntersperseSeparatorFactory<T, S> = (
  /** 当前插入位置左侧元素在输入数组中的索引号，从 `0` 开始 */
  index: number,

  /** 当前插入位置的上下文信息 */
  context: IntersperseSeparatorContext<T>
) => S

/**
 * 在数组的每两个相邻元素之间插入一个指定元素，返回新数组
 *
 * 也支持传入函数，会在每次插入时调用：第一个参数为当前插入位置的索引；第二个参数为包含上下文信息的对象；返回值作为该位置的插入元素。
 *
 * 默认情况下，若插入元素为 `undefined` 或插入函数返回 `undefined`，会跳过该位置的插入；可将 `canSkip` 配置项设为 `false` 来保留 `undefined`。
 *
 * @template T 数组元素的类型
 * @template S 插入元素的类型
 * @param input 输入的数组
 * @param separator 插入到每两个相邻元素之间的元素，或是按插入位置生成插入元素的函数（类型为 `IntersperseSeparatorFactory`）
 * @param options 可选的配置参数
 * @returns 插入元素后的新数组
 * @example
 * intersperse(['a', 'b', 'c'], '-')
 * // → ['a', '-', 'b', '-', 'c']
 *
 * intersperse(['a', 'b', 'c'], index => `-${index}-`)
 * // → ['a', '-0-', 'b', '-1-', 'c']
 *
 * // 使用上下文信息生成插入元素
 * intersperse([1, 2, 3], (index, { prev, next, newIndex }) => `${prev}-${next}@${newIndex}`)
 * // → [1, '1-2@1', 2, '2-3@3', 3]
 *
 * // 插入元素为 undefined 时默认跳过
 * intersperse(
 *   ['a', 'b', 'c', 'd'],
 *   index => (index === 1 ? undefined : '-')
 * )
 * // → ['a', '-', 'b', 'c', '-', 'd']
 *
 * // 在多个元素之间插入分隔符组件，设置 key 可以消除 JSX 的数组渲染警告
 * intersperse(
 *   tags.map(tag => <Tag key={tag.id} />),
 *   index => <Separator key={'separator-' + index} />
 * )
 */
export function intersperse<T, S>(
  input: readonly T[],
  separator: IntersperseSeparatorFactory<T, S>,
  options?: IntersperseOptions
): (T | S)[]
export function intersperse<T, S = T>(input: readonly T[], separator: S, options?: IntersperseOptions): (T | S)[]
export function intersperse<T, S>(
  input: readonly T[],
  separator: S | IntersperseSeparatorFactory<T, S>,
  options?: IntersperseOptions
): (T | S)[] {
  if (!Array.isArray(input)) {
    throw new OmnError(intersperse.name, '输入参数仅支持数组类型。')
  }

  const canSkipOption = options?.canSkip
  if (canSkipOption !== undefined && typeof canSkipOption !== 'boolean') {
    throw new OmnError(intersperse.name, '配置项 "canSkip" 仅支持布尔值。')
  }

  const canSkip = canSkipOption ?? true
  const isFactory = typeof separator === 'function'
  const result: (T | S)[] = []
  let separatorIndex = 0

  for (let idx = 0; idx < input.length; ++idx) {
    if (idx > 0) {
      const separatorValue = isFactory
        ? (separator as IntersperseSeparatorFactory<T, S>)(separatorIndex++, {
            prev: input[idx - 1],
            next: input[idx],
            newIndex: result.length,
          })
        : (separator as S)

      if (!(canSkip && separatorValue === undefined)) {
        result.push(separatorValue)
      }
    }
    result.push(input[idx])
  }

  return result
}
