/**
 * 允许上传的文件扩展名清单；不含 heic / heif。
 * 按图片、文档与代码/配置分组维护，顺序不影响校验。
 */
import { EXTENSIONS as image } from './image'
import { EXTENSIONS as document } from './document'
import { EXTENSIONS as codeAD } from './code-a-d'
import { EXTENSIONS as codeEL } from './code-e-l'
import { EXTENSIONS as codeMR } from './code-m-r'
import { EXTENSIONS as codeSZ } from './code-s-z'

export const ACCEPT_FILE_EXTS: string[] = [
  ...image,
  ...document,
  ...codeAD,
  ...codeEL,
  ...codeMR,
  ...codeSZ,
]
