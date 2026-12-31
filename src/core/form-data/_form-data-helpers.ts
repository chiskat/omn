import { isPlainObject } from 'lodash-es'

export const metadataKey = '__OMN_META__'

export interface FormDataMetadata {
  containers: Array<{ path: string; type: 'array' | 'object' }>
  files: string[]
  undefinedValues: string[]
}

export function isFileLike(input: unknown): input is Blob | File {
  if (typeof input !== 'object' || input === null) {
    return false
  }
  if (typeof Blob !== 'undefined' && input instanceof Blob) {
    return true
  }
  if (typeof File !== 'undefined' && input instanceof File) {
    return true
  }

  return false
}

export function isRecord(input: unknown): input is Record<string, unknown> {
  return isPlainObject(input)
}
