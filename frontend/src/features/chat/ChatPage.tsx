import { App as ChatApp } from './app/App'
import { ChatSurface } from './ChatSurface'
import styles from './ChatPage.module.css'

export default function ChatPage() {
  return (
    <ChatSurface className={styles.page}>
      <div className={styles.frame}>
        <ChatApp />
      </div>
    </ChatSurface>
  )
}
