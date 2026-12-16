import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

import { errorMessage } from '@/shared/api/client'
import type { BackupRef, BackupResult } from '@/types/models'

import { AdminToast, type AdminNotice } from '../AdminToast'
import {
  abortBackup,
  fetchBackupRemote,
  fetchBackupStatus,
  mergeBackup,
  overwriteBackup,
  pushBackup,
  resolveBackup,
  restoreBackup,
} from '../api'
import type { ConfirmOptions } from '../ConfirmDialog'
import { useConfirm } from '../useConfirm'
import { BackupNotes } from './BackupNotes'
import { mergePrompt, overwritePrompt, restorePrompt } from './prompts'
import { BackupRemoteForm } from './BackupRemoteForm'
import { BackupSummary } from './BackupSummary'
import { MergeConflictPanel } from './MergeConflictPanel'
import { RemoteBranchList } from './RemoteBranchList'
import { SafetyRefs } from './SafetyRefs'

export default function AdminBackupPage() {
  const client = useQueryClient()
  const [busy, setBusy] = useState('')
  const [notice, setNotice] = useState<AdminNotice | null>(null)
  const { confirm, dialog } = useConfirm()
  const { data, error, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['admin', 'backup'],
    queryFn: fetchBackupStatus,
    refetchInterval: 15_000,
    retry: false,
  })

  const run = async (key: string, action: () => Promise<BackupResult>) => {
    setBusy(key)
    setNotice(null)
    try {
      const result = await action()
      setNotice({ tone: result.ok ? 'success' : 'error', text: result.message })
    } catch (reason) {
      setNotice({ tone: 'error', text: errorMessage(reason) })
    } finally {
      setBusy('')
      await client.invalidateQueries({ queryKey: ['admin', 'backup'] })
    }
  }

  const ask = async (options: ConfirmOptions, key: string, work: () => Promise<BackupResult>) => {
    if (await confirm(options)) void run(key, work)
  }

  const merge = (branch: string) =>
    ask(mergePrompt(branch), `merge:${branch}`, () => mergeBackup(branch))

  const overwrite = (branch: string) =>
    ask(overwritePrompt(branch), `overwrite:${branch}`, () => overwriteBackup(branch))

  const restore = (item: BackupRef) =>
    ask(restorePrompt(item), `restore:${item.ref}`, () => restoreBackup(item.ref))

  return (
    <>
      <main className="admin-page">
        <div className="admin-page-head">
          <div>
            <p className="admin-kicker">DATA SYNC</p>
            <h1>数据备份</h1>
            <p className="admin-lede">
              每台机器只写自己的远端分支。可以把别的机器分支合并到本机，或整份覆盖本机。
            </p>
          </div>
          <div className="admin-head-actions">
            <button
              type="button"
              className="admin-button"
              disabled={isFetching}
              onClick={() => void refetch()}
            >
              {isFetching ? '刷新中…' : '刷新'}
            </button>
          </div>
        </div>

        {isLoading && !data && <p className="muted">正在读取仓库状态…</p>}
        {!isLoading && !data && (
          <div className="backup-card">
            <h2>读取失败</h2>
            <p className="backup-hint">{error ? errorMessage(error) : '没有读到备份状态。'}</p>
            <button type="button" className="admin-button" onClick={() => void refetch()}>
              重试
            </button>
          </div>
        )}

        {data && !data.repo && <BackupNotes ownBranch={data.ownBranch} missingRepo />}
        {data && (
          <BackupRemoteForm
            remote={data.remote}
            missingRepo={!data.repo}
            onSaved={() => void client.invalidateQueries({ queryKey: ['admin', 'backup'] })}
          />
        )}
        {data && data.repo && (
          <>
            <BackupSummary
              data={data}
              busy={busy === 'push'}
              onPush={() => void run('push', pushBackup)}
            />
            {data.merging && (
              <MergeConflictPanel
                branch={data.mergeBranch}
                conflicts={data.conflicts}
                busy={busy === 'resolve' || busy === 'abort'}
                onResolve={(choices) => void run('resolve', () => resolveBackup(choices))}
                onAbort={() => void run('abort', abortBackup)}
              />
            )}
            <RemoteBranchList
              branches={data.branches}
              busy={busy !== '' || data.merging}
              fetching={busy === 'fetch'}
              onFetch={() => void run('fetch', fetchBackupRemote)}
              onMerge={(branch) => void merge(branch)}
              onOverwrite={(branch) => void overwrite(branch)}
            />
            <SafetyRefs
              refs={data.safetyRefs ?? []}
              busy={busy !== '' || data.merging}
              onRestore={(item) => void restore(item)}
            />
            <BackupNotes ownBranch={data.ownBranch} />
          </>
        )}
      </main>
      <AdminToast notice={notice} onClose={() => setNotice(null)} />
      {dialog}
    </>
  )
}
