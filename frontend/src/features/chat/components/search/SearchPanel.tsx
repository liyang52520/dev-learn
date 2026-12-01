import { useTranslate } from '../../i18n/index'
import { IconCloseOutline16 } from '../base/icons'
import { IconButton } from '../base/IconButton'
import { closeSearchPanel, useSearchPanel } from './searchPanelState'
import { SourceCard } from './SourceCard'
import styles from './SearchPanel.module.css'

/** 右侧「搜索结果」面板；`overlay` 用于空间固定的悬浮窗，直接盖在容器上 */
export const SearchPanel = ({ overlay = false }: { overlay?: boolean } = {}) => {
  const t = useTranslate()
  const entry = useSearchPanel((state) => state.entry)
  const sources = useSearchPanel((state) => state.sources)
  const content = useSearchPanel((state) => state.content)
  if (!entry) {
    return null
  }
  return (
    <aside className={overlay ? `${styles.panel} ${styles.overlay}` : styles.panel}>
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
        {content ??
          sources.map((source) => (
            <SourceCard key={source.url} source={source} className={styles.item} />
          ))}
      </div>
    </aside>
  )
}
