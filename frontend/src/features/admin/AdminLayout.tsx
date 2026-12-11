import { Outlet } from 'react-router-dom'

import { AdminGuard } from './auth/AdminGuard'
import { AdminTopbar } from './AdminTopbar'

/**
 * 后台布局：登录守卫、页面外壳与顶栏只在这里出现一次。
 *
 * 改造前每个后台路由都自己包一层 `AdminGuard`、每个页面自己渲染 `<AdminTopbar />`
 * （9 处守卫、9 处顶栏，编辑页与预览页因为多个返回分支还要各写两三遍）。
 * 收成布局路由后新增后台页面不必再记得加这两样。
 *
 * `.admin-root` 提供整页背景与 `min-height: 100vh`，必须留在这里，
 * 否则加载态与错误态的页面背景会露白。
 */
export function AdminLayout() {
  return (
    <AdminGuard>
      <div className="admin-root">
        <AdminTopbar />
        <Outlet />
      </div>
    </AdminGuard>
  )
}
