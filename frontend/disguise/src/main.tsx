import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import LearningPage from '@/features/disguise/LearningPage'
import './base.css'

// 独立入口没有站点主题上下文，按站点存储的偏好先定下明暗，聊天区直接跟随。
const stored = localStorage.getItem('yg-theme')
const dark =
  stored === 'dark' ||
  (stored !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches)
document.documentElement.classList.toggle('dark', dark)
document.documentElement.style.colorScheme = dark ? 'dark' : 'light'

const container = document.getElementById('root')
if (!container) {
  throw new Error('缺少 #root 容器')
}

createRoot(container).render(
  <StrictMode>
    <LearningPage />
  </StrictMode>
)
