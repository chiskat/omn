import { OmnError } from '../../shared/omn-error'

export interface AutoNameOptions {
  /** 重名需要编号时的起始编号，默认 `1`，必须为非负整数 */
  start?: number

  /** 是否在名称未重名时也强制执行格式化并添加编号，默认 `false` */
  force?: boolean
}

/**
 * 查询名称是否已被占用的函数
 *
 * 返回值：
 * - 返回 `false`：当前名称未被占用，将使用此名称；
 * - 返回 `true`：当前名称已被占用；
 * - 返回 `number`：当前名称已被占用，且后续从该数字开始尝试编号，之前的编号全部跳过；若该数字小于 `start`，或不大于当前正在检查的编号，则忽略该数字并按 `true` 处理；
 * - 返回 `string[]`：相近的已占用名称列表，数组包含当前名称时视为已被占用；数组中的名称会被记录，后续尝试命中时将直接跳过，不再调用查询函数；输入不包含当前名称则表示当前名称未被占用。
 *
 * @example
 * // 常规用法
 * await autoName('未命名', name => list.includes(name))
 *
 * // 异步查询，此时推荐按前缀批量检查，避免多次循环耗时
 * await autoName('王小明', name => db.findNameByPrefix(name))
 */
export type AutoNameChecker = (
  /** 待查询的名称，可能是原名称或格式化后的候选名称 */
  name: string,

  /** 当前已添加的序号，检查用户原始输入时为 `undefined` */
  index?: number
) => boolean | number | string[] | PromiseLike<boolean | number | string[]>

/**
 * 用于生成候选名称的函数
 *
 * @example
 * const list = ['a', 'a-1']
 * await autoName('a', name => list.includes(name), (input, index) => `${input}-${index}`)
 * // → 'a-2'
 */
export type AutoNameFormatter = (
  /** 用户原始输入的名称 */
  input: string,

  /** 当前尝试的编号 */
  index: number
) => string | PromiseLike<string>

/**
 * 检测输入名称是否重名，重名时自动添加后缀，例如 “新建文件夹(1)”
 *
 * @param input 用户输入的名称
 * @param isNameTaken 查询名称是否已被占用的函数
 * @param formatter 可选的格式化函数，用于生成候选名称
 * @param options 可选的配置参数
 * @returns 可用的名称
 * @example
 * const list = ['未命名', '未命名(1)']
 * await autoName('未命名', name => list.includes(name))
 * // → '未命名(2)'
 *
 * await autoName('未命名', name => list.includes(name), (input, index) => `${input}-${index}`)
 * // → '未命名-1'
 *
 * // 查询函数支持直接返回列表
 * await autoName('未命名', name => list)
 * // → '未命名(1)'
 */
export async function autoName(
  input: string,
  isNameTaken: AutoNameChecker,
  formatter?: AutoNameFormatter,
  options?: AutoNameOptions
): Promise<string> {
  if (typeof input !== 'string') {
    throw new OmnError(autoName.name, '输入参数仅支持字符串类型。')
  } else if (typeof isNameTaken !== 'function') {
    throw new OmnError(autoName.name, '查询函数参数仅支持函数类型。')
  } else if (formatter !== undefined && typeof formatter !== 'function') {
    throw new OmnError(autoName.name, '格式化函数参数仅支持函数类型。')
  } else if (options !== undefined && (typeof options !== 'object' || options === null)) {
    throw new OmnError(autoName.name, '配置项参数仅支持对象输入。')
  }

  const startOption = options?.start
  if (startOption !== undefined && !(Number.isInteger(startOption) && startOption >= 0)) {
    throw new OmnError(autoName.name, '配置项 "start" 仅支持非负整数。')
  }

  const forceOption = options?.force
  if (forceOption !== undefined && typeof forceOption !== 'boolean') {
    throw new OmnError(autoName.name, '配置项 "force" 仅支持布尔值。')
  }

  const start = startOption ?? 1
  const force = forceOption ?? false
  const createName = formatter ?? ((name: string, index: number) => `${name}(${index})`)

  const skippedNames = new Set<string>()

  const checkName = async (name: string, nextIndex: number, index?: number): Promise<boolean | number> => {
    if (skippedNames.has(name)) {
      return true
    }

    const taken = await isNameTaken(name, index)
    if (Array.isArray(taken)) {
      for (const item of taken) {
        skippedNames.add(item)
      }
      return taken.includes(name)
    }
    if (typeof taken === 'number') {
      return Number.isInteger(taken) && taken >= nextIndex ? taken : true
    }
    return taken
  }

  let index = start

  if (!force) {
    const inputTaken = await checkName(input, start)
    if (inputTaken === false) {
      return input
    }
    if (typeof inputTaken === 'number') {
      index = inputTaken
    }
  }

  for (;;) {
    const candidate = await createName(input, index)
    if (typeof candidate !== 'string') {
      throw new OmnError(autoName.name, '格式化函数必须返回字符串。')
    }

    const candidateTaken = await checkName(candidate, index + 1, index)
    if (candidateTaken === false) {
      return candidate
    }
    index = typeof candidateTaken === 'number' ? candidateTaken : index + 1
  }
}
