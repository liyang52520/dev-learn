import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'

import { PageSkeleton } from '@/shared/components/PageSkeleton'

import { useAuth } from './useAuth'

export function AdminGuard({ children }: { children: ReactNode }) {
  const location = useLocation()
  const { authenticated, isPending } = useAuth()

  if (isPending) return <PageSkeleton />
  if (!authenticated) {
    return (
      <Navigate
        to="/admin/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    )
  }
  return <>{children}</>
}
