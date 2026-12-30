import { OmnError } from './omn-error'

export interface UsePresenceStateOptions {
  /** 退出时延迟卸载的时长（毫秒），应与 CSS 过渡时长一致，默认为 `0` */
  delay?: number

  /**
   * 自定义帧调度函数，用于替代 `requestAnimationFrame`
   *
   * 默认使用 `requestAnimationFrame`；运行环境不存在该 API 时，自动使用 `setTimeout(callback, 16)` 代替。
   */
  customRaf?: (
    /** 需要在下一帧执行的回调函数 */
    callback: () => void
  ) => () => void
}

const FALLBACK_FRAME_INTERVAL = 16

const defaultRequestFrame = (callback: () => void): (() => void) => {
  if (typeof requestAnimationFrame === 'function') {
    const id = requestAnimationFrame(() => {
      callback()
    })

    return () => {
      if (typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(id)
      }
    }
  }

  const id = setTimeout(callback, FALLBACK_FRAME_INTERVAL)

  return () => {
    clearTimeout(id)
  }
}

/**
 * 解析并校验 `usePresenceState` 的配置项，返回填充默认值后的完整配置
 *
 * @param options 可选的配置项
 * @returns 填充默认值后的完整配置
 */
export function resolveUsePresenceStateOptions(options?: UsePresenceStateOptions): Required<UsePresenceStateOptions> {
  if (options !== undefined && (typeof options !== 'object' || options === null || Array.isArray(options))) {
    throw new OmnError('usePresenceState', '配置项参数仅支持对象输入。')
  }

  const { delay = 0, customRaf = defaultRequestFrame } = options || {}

  if (typeof delay !== 'number' || !Number.isFinite(delay) || delay < 0) {
    throw new OmnError('usePresenceState', '配置项 "delay" 仅支持非负有限数字。')
  } else if (typeof customRaf !== 'function') {
    throw new OmnError('usePresenceState', '配置项 "customRaf" 仅支持函数。')
  }

  return { delay, customRaf }
}
