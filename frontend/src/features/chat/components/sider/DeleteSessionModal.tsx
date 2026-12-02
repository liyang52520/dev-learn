import { useState } from 'react'
import { useTranslate } from '../../i18n/index'
import { removeSession } from '../../services/chat/store'
import type { SessionSummary } from '../../services/chat/types'
import { Button } from '../base/Button'
import { Modal } from '../base/Modal'
import { showToast } from '../base/toastState'

/** 删除会话确认框：删除期间禁用两个按钮，失败时保留弹窗并提示。 */
export const DeleteSessionModal = ({
  session,
  onClose,
}: {
  session: SessionSummary
  onClose: () => void
}) => {
  const t = useTranslate()
  const [pending, setPending] = useState(false)

  return (
    <Modal
      title={t('deleteSessionModalContentTitle')}
      onClose={() => {
        if (!pending) {
          onClose()
        }
      }}
      footer={
        <>
          <Button variant="outlined" disabled={pending} onClick={onClose}>
            {t('cancel')}
          </Button>
          <Button
            variant="danger"
            disabled={pending}
            onClick={async () => {
              setPending(true)
              try {
                if (await removeSession(session.id)) {
                  onClose()
                } else {
                  showToast({ key: 'sessionDeleteFailed', type: 'error' })
                }
              } finally {
                setPending(false)
              }
            }}
          >
            {t('delete')}
          </Button>
        </>
      }
    >
      {t('deleteSessionWithFilesDescription')}
    </Modal>
  )
}
