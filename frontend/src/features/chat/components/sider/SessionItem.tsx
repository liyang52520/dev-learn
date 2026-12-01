import clsx from 'clsx'
import { memo, useState } from 'react'
import { useTranslate } from '../../i18n/index'
import { IconEditOutline16, IconEllipsisOutline16, IconTrashOutline16 } from '../base/icons'
import { renameSession, selectSession } from '../../services/chat/store'
import type { SessionSummary } from '../../services/chat/types'
import { IconButton } from '../base/IconButton'
import { Menu } from '../base/Menu'
import { closeMobileSider } from './mobileSiderState'
import styles from './SessionItem.module.css'

export const SessionItem = memo(function SessionItem({
  session,
  active,
  onDelete,
  inertMenu = false,
}: {
  session: SessionSummary
  active: boolean
  onDelete: () => void
  /** 伪装页的学习会话：菜单照常展示，点击不执行重命名/删除 */
  inertMenu?: boolean
}) {
  const t = useTranslate()
  const [editing, setEditing] = useState(false)
  const displayTitle = session.title || t('untitledChat')

  if (editing) {
    const finish = (title: string) => {
      setEditing(false)
      if (title.trim() && title.trim() !== displayTitle) {
        renameSession(session.id, title.trim())
      }
    }
    return (
      <input
        className={styles.renameInput}
        defaultValue={displayTitle}
        autoFocus
        onFocus={(event) => event.target.select()}
        onBlur={(event) => finish(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
            finish(event.currentTarget.value)
          } else if (event.key === 'Escape') {
            setEditing(false)
          }
        }}
      />
    )
  }

  return (
    <div
      className={clsx(styles.item, active && styles.active)}
      onClick={() => {
        selectSession(session.id)
        closeMobileSider()
      }}
    >
      <div className={styles.title}>{displayTitle}</div>
      <div className={styles.action} onClick={(event) => event.stopPropagation()}>
        <Menu
          options={[
            {
              key: 'rename',
              label: t('sessionItemMenuRenameOption'),
              icon: <IconEditOutline16 />,
              onSelect: () => {
                if (!inertMenu) {
                  setEditing(true)
                }
              },
            },
            {
              key: 'delete',
              label: t('delete'),
              icon: <IconTrashOutline16 />,
              danger: true,
              onSelect: () => {
                if (!inertMenu) {
                  onDelete()
                }
              },
            },
          ]}
        >
          {({ toggle }) => (
            <IconButton
              icon={<IconEllipsisOutline16 />}
              aria-label={t('more')}
              onClick={toggle}
            />
          )}
        </Menu>
      </div>
    </div>
  )
})
