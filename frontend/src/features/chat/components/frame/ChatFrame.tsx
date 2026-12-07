import type { ReactNode, Ref } from 'react'

import { SearchPanel } from '../search/SearchPanel'
import { CollapsedSider } from '../sider/CollapsedSider'
import { MobileSider, Sider } from '../sider/Sider'
import styles from './ChatFrame.module.css'

/**
 * 对话页外框：左侧栏（桌面折叠 / 移动端抽屉）+ 主区 + 右侧搜索结果面板。
 * `/chat` 与伪装学习页共用，保证两页的开合动效一致。
 */
export const ChatFrame = ({
  frameRef,
  isMobile,
  collapsed,
  official = false,
  onSearch,
  notice,
  children,
}: {
  frameRef: Ref<HTMLDivElement>
  isMobile: boolean
  /** 桌面端左侧栏是否收起；收起时侧栏保留挂载，只做宽度过渡 */
  collapsed: boolean
  /** 伪装学习页：侧栏用官方布局 */
  official?: boolean
  onSearch: () => void
  /** 主区顶部的提示条（如保存失败） */
  notice?: ReactNode
  children: ReactNode
}) => (
  <div ref={frameRef} className={styles.frame}>
    {isMobile ? (
      <MobileSider onSearch={onSearch} official={official} />
    ) : (
      <Sider collapsed={collapsed} onSearch={onSearch} official={official} />
    )}
    <main className={styles.main}>
      {notice}
      <div className={styles.content}>
        <CollapsedSider collapsed={collapsed && !isMobile} />
        {children}
      </div>
    </main>
    <SearchPanel />
  </div>
)
