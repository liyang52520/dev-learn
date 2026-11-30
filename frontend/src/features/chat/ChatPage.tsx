import { useNavigate } from 'react-router-dom'

import { App as ChatApp } from './app/App'
import { ChatSurface } from './ChatSurface'
import { useDock } from './dock/dockState'
import styles from './ChatPage.module.css'

export default function ChatPage() {
  const navigate = useNavigate()
  const openDock = useDock((state) => state.openDock)

  const collapse = () => {
    const back = sessionStorage.getItem('chat:return-to')
    openDock()
    if (back && back !== '/chat') {
      navigate(back)
    } else {
      navigate('/')
    }
  }

  return (
    <ChatSurface className={styles.page}>
      <div className={styles.frame}>
        <ChatApp />
        <button type="button" className={styles.collapse} onClick={collapse}>
          收起为悬浮窗
        </button>
      </div>
    </ChatSurface>
  )
}
