import { useCallback, useState } from 'react'

import { ConfirmDialog, type ConfirmOptions } from './ConfirmDialog'

type Pending = ConfirmOptions & { resolve: (ok: boolean) => void }

/**
 * 用弹窗替代 window.confirm，调用处保持 `if (!(await confirm({...}))) return` 的写法。
 *
 * 返回的 `dialog` 必须渲染到页面里（放在组件树末尾即可），否则不会显示。
 */
export function useConfirm() {
  const [pending, setPending] = useState<Pending | null>(null)

  const confirm = useCallback(
    (options: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        setPending({ ...options, resolve })
      }),
    [],
  )

  const settle = useCallback(
    (ok: boolean) => {
      setPending((current) => {
        current?.resolve(ok)
        return null
      })
    },
    [],
  )

  const dialog = pending ? (
    <ConfirmDialog
      {...pending}
      onConfirm={() => settle(true)}
      onCancel={() => settle(false)}
    />
  ) : null

  return { confirm, dialog }
}
