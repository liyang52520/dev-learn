import clsx from 'clsx'

import { IconPanelLeftOutline16, NewChatIcon } from '../base/icons'
import { useTranslate } from '../../i18n/index'
import { setSiderCollapsed } from '../../services/settings'
import { newChat } from '../../services/chat/store'
import { IconButton } from '../base/IconButton'
import motion from './siderMotion.module.css'
import styles from './Sider.module.css'

/** 收起后左上角的按钮组：侧栏收起时淡入，展开时淡出但保留挂载 */
export const CollapsedSider = ({ collapsed = true }: { collapsed?: boolean }) => {
  const t = useTranslate()
  return (
    <div
      className={clsx(motion.collapsedButtons, collapsed && motion.collapsedButtonsShown)}
      inert={!collapsed}
      aria-hidden={!collapsed}
    >
      <div className={styles.collapsedGroup}>
        <IconButton
          size="m"
          tone="primary"
          icon={<IconPanelLeftOutline16 />}
          tooltip={t('expandSiderbarButton')}
          onClick={() => setSiderCollapsed(false)}
        />
        <IconButton
          size="m"
          tone="primary"
          icon={<NewChatIcon />}
          tooltip={t('newChat')}
          onClick={newChat}
        />
      </div>
    </div>
  )
}
