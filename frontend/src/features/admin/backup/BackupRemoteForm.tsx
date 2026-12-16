import { useEffect, useState } from 'react'

import { errorMessage } from '@/shared/api/client'
import type { BackupRemoteProbe } from '@/types/models'

import { useConfirm } from '../useConfirm'
import { probeBackupRemote, saveBackupRemote } from '../api'

type Props = {
  remote: string
  missingRepo: boolean
  onSaved: () => void
}

/** 远端地址配置：地址存在数据仓自己的 .git/config，这里读写它。 */
export function BackupRemoteForm({ remote, missingRepo, onSaved }: Props) {
  const [value, setValue] = useState(remote)
  const [probe, setProbe] = useState<BackupRemoteProbe | null>(null)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const { confirm, dialog } = useConfirm()

  // 状态刷新（15 秒一次）会带回服务端的真实地址，用户没在编辑时跟着同步。
  useEffect(() => {
    setValue((current) => (current === '' || current === remote ? remote : current))
  }, [remote])

  const dirty = value.trim() !== remote

  const run = async (kind: 'probe' | 'save') => {
    const url = value.trim()
    if (!url) {
      setError('请填写远端地址')
      setProbe(null)
      return
    }
    setBusy(kind)
    setError('')
    try {
      const result = kind === 'probe' ? await probeBackupRemote(url) : await saveBackupRemote(url)
      setProbe(result)
      if (kind === 'save' && result.ok) {
        onSaved()
      }
    } catch (reason) {
      setProbe(null)
      setError(errorMessage(reason))
    } finally {
      setBusy('')
    }
  }

  const save = async () => {
    if (!dirty) return
    const ok = await confirm({
      title: '更换远端地址',
      message:
        `将把 origin 改为 ${value.trim()}\n` +
        '地址保存后立即生效。若新仓库没有对应分支，下一次「推送本机」会把本机数据推上去；' +
        '若新仓库已有别的历史，推送可能被拒绝，需要你自己决定推送还是覆盖。',
      confirmText: '保存地址',
    })
    if (ok) void run('save')
  }

  return (
    <section className="backup-card">
      <h2>远端地址</h2>
      <p className="backup-hint">
        地址保存在 <code>backend/data/.git/config</code> 的 <code>origin</code> 上，主仓不跟踪。
        留空不可保存；换地址不会改动本机历史与工作区。
      </p>
      <div className="backup-remote-row">
        <input
          className="backup-remote-input"
          type="text"
          spellCheck={false}
          autoComplete="off"
          placeholder="git@github.com:用户名/仓库.git"
          value={value}
          disabled={missingRepo || busy !== ''}
          onChange={(event) => {
            setValue(event.target.value)
            setProbe(null)
            setError('')
          }}
        />
        <button
          type="button"
          className="admin-button"
          disabled={missingRepo || busy !== '' || !value.trim()}
          onClick={() => void run('probe')}
        >
          {busy === 'probe' ? '测试中…' : '测试连接'}
        </button>
        <button
          type="button"
          className="admin-button primary"
          disabled={missingRepo || busy !== '' || !dirty}
          onClick={() => void save()}
        >
          {busy === 'save' ? '保存中…' : '保存地址'}
        </button>
      </div>

      {error && <p className="backup-warn">{error}</p>}
      {probe && (
        <p className={probe.ok ? 'backup-hint' : 'backup-warn'}>
          {probe.message}
          {probe.ok && !probe.empty && probe.branches?.[0] && (
            <>
              {' '}
              可把 <code>{probe.branches[0]}</code> 合并到本机，或整份覆盖本机。
            </>
          )}
        </p>
      )}
      {!dirty && remote && <p className="backup-hint">当前地址：{remote}</p>}
      {dialog}
    </section>
  )
}
