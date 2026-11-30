/** 把页面里的图片按登录态取回，转成可以走进上传流程的 File。 */

const MAX_IMAGE_BYTES = 20 * 1024 * 1024

const extensionOf = (blob: Blob, src: string) => {
  const byType = blob.type.split('/')[1]?.replace('jpeg', 'jpg')
  if (byType) {
    return byType
  }
  const match = src.split('?')[0].match(/\.([a-z0-9]+)$/i)
  return match?.[1] ?? 'png'
}

/** 非图片、超过 20 MB 或请求失败时抛错，由调用方决定降级成文字引用。 */
export const fetchPageImage = async (src: string, alt: string): Promise<File> => {
  const response = await fetch(src, { credentials: 'include' })
  if (!response.ok) {
    throw new Error('image-fetch-failed')
  }
  const blob = await response.blob()
  if (!blob.type.startsWith('image/') || blob.size > MAX_IMAGE_BYTES) {
    throw new Error('image-too-large')
  }
  const name = `${(alt || '图片').replace(/[\\/:*?"<>|]/g, '_').slice(0, 40)}.${extensionOf(blob, src)}`
  return new File([blob], name, { type: blob.type })
}
