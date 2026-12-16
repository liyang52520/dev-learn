import { apiGet, apiSend, apiUpload } from '@/shared/api/client'
import type {
  AdminPostList,
  AdminQuestion,
  AuthState,
  BackupRemoteProbe,
  BackupResult,
  BackupStatus,
  BankListResponse,
  BlogGuide,
  ChatConfig,
  ChatConfigUpdate,
  CreateQuestionRequest,
  DeleteQuestionResponse,
  FrontMatter,
  NoteUploadResponse,
  PreviewResponse,
  PublishResponse,
  QuestionMutationResponse,
  QuestionWrite,
  RawPost,
  ReviewConfig,
  ReviewConfigUpdate,
  ReviewStats,
  StudyOverview,
  UploadResponse,
} from '@/types/models'

export function login(password: string): Promise<AuthState> {
  return apiSend<AuthState>('POST', '/api/admin/auth/login', { password })
}

export function setupPassword(password: string): Promise<AuthState> {
  return apiSend<AuthState>('POST', '/api/admin/auth/setup', { password })
}

export function logout(): Promise<AuthState> {
  return apiSend<AuthState>('POST', '/api/admin/auth/logout')
}

export function fetchMe(): Promise<AuthState> {
  return apiGet<AuthState>('/api/admin/auth/me')
}

export function listAdminPosts(status = '', q = ''): Promise<AdminPostList> {
  return apiGet<AdminPostList>('/api/admin/posts', { status, q })
}

export function fetchBlogGuide(): Promise<BlogGuide> {
  return apiGet<BlogGuide>('/api/admin/blog/guide')
}

export function saveBlogGuide(content: string): Promise<BlogGuide> {
  return apiSend<BlogGuide>('PUT', '/api/admin/blog/guide', { content })
}

export function fetchRawPost(type: string, slug: string): Promise<{ post: RawPost; type: string }> {
  return apiGet(`/api/admin/posts/${type}/${encodeURIComponent(slug)}`)
}

export function createPost(title: string): Promise<RawPost> {
  return apiSend<RawPost>('POST', '/api/admin/posts', { title })
}

export function savePost(
  type: string,
  slug: string,
  front: FrontMatter,
  body: string,
): Promise<{ ok: boolean }> {
  return apiSend('PUT', `/api/admin/posts/${type}/${encodeURIComponent(slug)}`, { type, front, body })
}

export function publishPost(type: string, slug: string): Promise<PublishResponse> {
  return apiSend('POST', `/api/admin/posts/${type}/${encodeURIComponent(slug)}/publish`)
}

export function unpublishPost(type: string, slug: string): Promise<PublishResponse> {
  return apiSend('POST', `/api/admin/posts/${type}/${encodeURIComponent(slug)}/unpublish`)
}

export function deletePost(type: string, slug: string): Promise<{ ok: boolean }> {
  return apiSend('DELETE', `/api/admin/posts/${type}/${encodeURIComponent(slug)}`)
}

export function previewMarkdown(body: string): Promise<PreviewResponse> {
  return apiSend<PreviewResponse>('POST', '/api/admin/preview', { body })
}

export function uploadImage(file: File): Promise<UploadResponse> {
  return apiUpload<UploadResponse>('/api/admin/upload', file)
}

export function fetchStudyConfig(): Promise<ReviewConfig> {
  return apiGet<ReviewConfig>('/api/admin/study/config')
}

export function saveStudyConfig(config: ReviewConfigUpdate): Promise<ReviewConfig> {
  return apiSend<ReviewConfig>('POST', '/api/admin/study/config', config)
}

export function fetchStudyStats(): Promise<ReviewStats> {
  return apiGet<ReviewStats>('/api/admin/study/stats')
}

export function fetchStudyOverview(): Promise<StudyOverview> {
  return apiGet<StudyOverview>('/api/admin/study/overview')
}

export function fetchQuestionBank(topic = '', q = ''): Promise<BankListResponse> {
  return apiGet<BankListResponse>('/api/admin/study/bank', { topic, q })
}

export function fetchAdminQuestion(topicId: string, qid: string): Promise<AdminQuestion> {
  return apiGet<AdminQuestion>(
    `/api/admin/study/bank/questions/${encodeURIComponent(topicId)}/${encodeURIComponent(qid)}`,
  )
}

export function createQuestion(payload: CreateQuestionRequest): Promise<QuestionMutationResponse> {
  return apiSend<QuestionMutationResponse>('POST', '/api/admin/study/bank/questions', payload)
}

export function updateQuestion(
  topicId: string,
  qid: string,
  payload: QuestionWrite,
): Promise<QuestionMutationResponse> {
  return apiSend<QuestionMutationResponse>(
    'PUT',
    `/api/admin/study/bank/questions/${encodeURIComponent(topicId)}/${encodeURIComponent(qid)}`,
    payload,
  )
}

export function deleteQuestion(topicId: string, qid: string): Promise<DeleteQuestionResponse> {
  return apiSend<DeleteQuestionResponse>(
    'DELETE',
    `/api/admin/study/bank/questions/${encodeURIComponent(topicId)}/${encodeURIComponent(qid)}`,
  )
}

export function uploadNote(
  topicId: string,
  file: File,
  fields: { no: number; group: number },
): Promise<NoteUploadResponse> {
  return apiUpload<NoteUploadResponse>(
    `/api/admin/study/bank/${encodeURIComponent(topicId)}/upload`,
    file,
    fields,
  )
}

export function fetchBackupStatus(): Promise<BackupStatus> {
  return apiGet<BackupStatus>('/api/admin/backup/status')
}

export function pushBackup(): Promise<BackupResult> {
  return apiSend<BackupResult>('POST', '/api/admin/backup/push')
}

export function fetchBackupRemote(): Promise<BackupResult> {
  return apiSend<BackupResult>('POST', '/api/admin/backup/fetch')
}

export function mergeBackup(branch: string): Promise<BackupResult> {
  return apiSend<BackupResult>('POST', '/api/admin/backup/merge', { branch })
}

export function resolveBackup(resolutions: Record<string, 'local' | 'remote'>): Promise<BackupResult> {
  return apiSend<BackupResult>('POST', '/api/admin/backup/resolve', { resolutions })
}

export function abortBackup(): Promise<BackupResult> {
  return apiSend<BackupResult>('POST', '/api/admin/backup/abort')
}

export function overwriteBackup(branch: string): Promise<BackupResult> {
  return apiSend<BackupResult>('POST', '/api/admin/backup/overwrite', { branch })
}

export function restoreBackup(ref: string): Promise<BackupResult> {
  return apiSend<BackupResult>('POST', '/api/admin/backup/restore', { ref })
}

export function probeBackupRemote(url: string): Promise<BackupRemoteProbe> {
  return apiSend<BackupRemoteProbe>('POST', '/api/admin/backup/remote/probe', { url })
}

export function saveBackupRemote(url: string): Promise<BackupRemoteProbe> {
  return apiSend<BackupRemoteProbe>('POST', '/api/admin/backup/remote', { url })
}

export function fetchChatConfig(): Promise<ChatConfig> {
  return apiGet<ChatConfig>('/api/admin/chat/config')
}

export function saveChatConfig(config: ChatConfigUpdate): Promise<ChatConfig> {
  return apiSend<ChatConfig>('POST', '/api/admin/chat/config', config)
}
