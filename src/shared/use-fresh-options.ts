import { OmnError } from './omn-error'

export interface UseFreshOptions {
  /** 定时重新计算的时间间隔（毫秒），设置为 `0` 或省略则不启用定时重新计算，默认为 `0` */
  interval?: number

  /** 浏览器页面重新可见或窗口重新获得焦点时是否重新计算，默认为 `false` */
  revalidateOnFocus?: boolean
}

/**
 * 解析并校验 `useFresh` 的配置项，返回填充默认值后的完整配置
 *
 * @param options 可选的配置项
 * @returns 填充默认值后的完整配置
 */
export function resolveUseFreshOptions(options?: UseFreshOptions): Required<UseFreshOptions> {
  if (options !== undefined && (typeof options !== 'object' || options === null || Array.isArray(options))) {
    throw new OmnError('useFresh', '配置项参数仅支持对象输入。')
  }

  const { interval = 0, revalidateOnFocus = false } = options || {}

  if (typeof interval !== 'number' || !Number.isFinite(interval) || interval < 0) {
    throw new OmnError('useFresh', '配置项 "interval" 仅支持非负有限数字。')
  } else if (typeof revalidateOnFocus !== 'boolean') {
    throw new OmnError('useFresh', '配置项 "revalidateOnFocus" 仅支持布尔值。')
  }

  return { interval, revalidateOnFocus }
}
