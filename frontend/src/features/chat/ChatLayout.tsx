import { Outlet } from 'react-router-dom'

import { Header } from '@/app/layout/Header'
import styles from './ChatLayout.module.css'

/** 对话页保留站点顶栏，但不显示页脚，让聊天区占满剩余高度。 */
export function ChatLayout() {
  return (
    <div className={styles.layout}>
      <Header />
      <main className={styles.body}>
        <Outlet />
      </main>
    </div>
  )
}
