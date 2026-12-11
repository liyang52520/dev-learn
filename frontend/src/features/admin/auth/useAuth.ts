import { useQuery } from '@tanstack/react-query'

import { fetchMe } from '../api'

/**
 * 全站共用的登录态。
 *
 * 博客是公开面：匿名读者不能触发任何私有接口，所以顶栏、页脚与对话浮层
 * 都要先问一次登录态再决定渲染什么；`['admin', 'me']` 与 AdminGuard 共用一份缓存。
 */
export function useAuth() {
  const { data, isPending } = useQuery({
    queryKey: ['admin', 'me'],
    queryFn: fetchMe,
    staleTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  })
  return { authenticated: data?.authenticated === true, isPending }
}
