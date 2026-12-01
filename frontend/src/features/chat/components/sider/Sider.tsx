import clsx from 'clsx'
import { useEffect, useMemo, useState } from 'react'
import { useTranslate } from '../../i18n/index'
import {
  IconPanelLeftOutline16,
  IconSearchOutline16,
  NewChatIcon,
} from '../base/icons'
import { DeepSeekLogo } from '../base/DeepSeekLogo'
import { setSiderCollapsed } from '../../services/settings'
import { groupSessions } from '../../services/chat/sessionGroups'
import { newChat, removeSession, useChatStore } from '../../services/chat/store'
import type { SessionSummary } from '../../services/chat/types'
import { Button } from '../base/Button'
import { IconButton } from '../base/IconButton'
import { Modal } from '../base/Modal'
import { showToast } from '../base/toastState'
import { Tooltip } from '../base/Tooltip'
import { closeMobileSider, useMobileSider } from './mobileSiderState'
import { SessionItem } from './SessionItem'
import styles from './Sider.module.css'

/** 官方的会话分组图标：伪装页分组标题右侧的筛选入口 */
const GroupFilterIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
    <path
      d="M2.5 5h7M12.5 5h1M2.5 11h1M6.5 11h7"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
    />
    <circle cx="11" cy="5" r="1.6" stroke="currentColor" strokeWidth="1.2" />
    <circle cx="5" cy="11" r="1.6" stroke="currentColor" strokeWidth="1.2" />
  </svg>
)

/** 展开的侧边栏：名称与收起按钮、开启新对话、按时间分组的会话列表；移动端放在抽屉里 */
export const Sider = ({
  mobile = false,
  onSearch,
  official = false,
}: {
  mobile?: boolean
  onSearch: () => void
  /** 伪装学习页：按官方布局显示字标、整行新对话按钮与分组图标 */
  official?: boolean
}) => {
  const t = useTranslate()
  const sessions = useChatStore((state) => state.sessions)
  const activeId = useChatStore((state) => state.activeId)
  const [now, setNow] = useState(Date.now)
  const groups = useMemo(() => groupSessions(sessions, now, t), [sessions, now, t])
  const [deleting, setDeleting] = useState<SessionSummary | null>(null)
  const [deletePending, setDeletePending] = useState(false)

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const refresh = () => {
      clearTimeout(timer)
      const time = Date.now()
      setNow(time)
      const midnight = new Date(time).setHours(24, 0, 0, 0)
      timer = setTimeout(refresh, midnight - time)
    }
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refresh()
      }
    }
    refresh()
    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('focus', refresh)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('focus', refresh)
    }
  }, [])

  const startNew = () => {
    newChat()
    closeMobileSider()
  }

  return (
    <div className={clsx(styles.sider, mobile && styles.mobile)}>
      {official ? (
        <>
          <div className={styles.brand}>
            <DeepSeekLogo className={styles.brandLogo} />
            <div className={styles.brandActions}>
              <IconButton
                size="m"
                icon={<IconSearchOutline16 />}
                tooltip={t('sessionSearchAction')}
                tooltipPlacement="bottom"
                onClick={onSearch}
              />
              <IconButton
                size="m"
                icon={<IconPanelLeftOutline16 />}
                tooltip={t('collapseSiderbarButton')}
                tooltipPlacement="bottom"
                onClick={() => (mobile ? closeMobileSider() : setSiderCollapsed(true))}
              />
            </div>
          </div>
          <button type="button" className={styles.newChatWide} onClick={startNew}>
            <NewChatIcon />
            <span>{t('newChat')}</span>
          </button>
        </>
      ) : (
        <div className={styles.top}>
          <button type="button" className={styles.newChat} onClick={startNew}>
            <span className={styles.newChatIcon}>
              <NewChatIcon />
            </span>
            {t('newChat')}
          </button>
          <IconButton
            size="m"
            icon={<IconSearchOutline16 />}
            tooltip={t('sessionSearchAction')}
            tooltipPlacement="bottom"
            onClick={onSearch}
          />
          <IconButton
            size="m"
            icon={<IconPanelLeftOutline16 />}
            tooltip={t('collapseSiderbarButton')}
            tooltipPlacement="bottom"
            onClick={() => (mobile ? closeMobileSider() : setSiderCollapsed(true))}
          />
        </div>
      )}
      <div className={styles.listWrap}>
        <div className={styles.list}>
          {groups.map((group, index) => (
            <div key={group.key} className={styles.section}>
              <div className={styles.sectionHeader}>
                <span>{group.label}</span>
                {official && index === 0 ? (
                  <Tooltip content={t('multiSelectAction')} placement="bottom">
                    <button
                      type="button"
                      className={styles.sectionFilter}
                      aria-label={t('multiSelectAction')}
                    >
                      <GroupFilterIcon />
                    </button>
                  </Tooltip>
                ) : null}
              </div>
              {group.sessions.map((session) => (
                <SessionItem
                  key={session.id}
                  session={session}
                  active={session.id === activeId}
                  inertMenu={session.kind === 'learning'}
                  onDelete={() => setDeleting(session)}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      {deleting ? (
        <Modal
          title={t('deleteSessionModalContentTitle')}
          onClose={() => {
            if (!deletePending) {
              setDeleting(null)
            }
          }}
          footer={
            <>
              <Button variant="outlined" disabled={deletePending} onClick={() => setDeleting(null)}>
                {t('cancel')}
              </Button>
              <Button
                variant="danger"
                disabled={deletePending}
                onClick={async () => {
                  setDeletePending(true)
                  try {
                    if (await removeSession(deleting.id)) {
                      setDeleting(null)
                    } else {
                      showToast({ key: 'sessionDeleteFailed', type: 'error' })
                    }
                  } finally {
                    setDeletePending(false)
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
      ) : null}
    </div>
  )
}

/** 移动端抽屉：浮在页面上方，点空白区域关闭。 */
export const MobileSider = ({
  onSearch,
  official = false,
}: {
  onSearch: () => void
  official?: boolean
}) => {
  const open = useMobileSider((state) => state.open)
  if (!open) {
    return null
  }
  return (
    <>
      <div className={styles.drawerMask} onClick={closeMobileSider} />
      <div className={styles.drawer}>
        <Sider mobile onSearch={onSearch} official={official} />
      </div>
    </>
  )
}
