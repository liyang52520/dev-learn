import clsx from 'clsx'

import { useTranslate } from '../../i18n/index'
import { IconCloseOutline16 } from '../base/icons'
import { IconButton } from '../base/IconButton'
import { closeSearchPanel, useSearchPanel } from './searchPanelState'
import { SourceCard } from './SourceCard'
import { useLastContent, usePresence } from './usePresence'
import styles from './SearchPanel.module.css'

/**
 * 右侧「搜索结果」面板；`overlay` 用于空间固定的悬浮窗，直接盖在容器上。
 * 外层占位负责宽度过渡（把对话区挤窄），内层负责淡入与位移，关闭时先播完动画再卸载。
 */
export const SearchPanel = ({ overlay = false }: { overlay?: boolean } = {}) => {
  const t = useTranslate()
  const entry = useSearchPanel((state) => state.entry)
  const sources = useSearchPanel((state) => state.sources)
  const content = useSearchPanel((state) => state.content)
  const { mounted, open } = usePresence(entry !== null)
  // 收起动画期间内容已被清空，沿用上一份，避免面板先变空白再滑出
  const lastSources = useLastContent(sources)
  const lastContent = useLastContent(content)

  if (!mounted) {
    return null
  }
  return (
    <div
      className={clsx(styles.slot, overlay && styles.overlay, open && styles.open)}
      aria-hidden={!entry}
    >
      <aside className={styles.panel} inert={!entry}>
        <div className={styles.header}>
          <div role="heading" className={styles.title}>
            {t('searchResult')}
          </div>
          <IconButton
            icon={<IconCloseOutline16 />}
            aria-label={t('close')}
            onClick={closeSearchPanel}
          />
        </div>
        <div className={styles.content}>
          {lastContent ??
            lastSources.map((source) => (
              <SourceCard key={source.url} source={source} className={styles.item} />
            ))}
        </div>
      </aside>
    </div>
  )
}
