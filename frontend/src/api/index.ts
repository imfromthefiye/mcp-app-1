import type { FileVersion, ProjectFile, SearchResult } from '../types'

/** In dev, default to same-origin `/api` (see Vite `server.proxy`). Override with `VITE_API_BASE_URL`. */
const rawBase = import.meta.env.VITE_API_BASE_URL
const BASE_URL =
  typeof rawBase === 'string' && rawBase.trim() !== ''
    ? rawBase.trim().replace(/\/$/, '')
    : '/api'

const CONNECTION_MESSAGE =
  'Cannot connect to the API. From the repo root run `npm run dev:backend` (default port 3849; set `PORT` in `backend/.env` if that port is busy), then refresh this page.'

function anthropicAuthHeaders(): Record<string, string> {
  const key = import.meta.env.VITE_ANTHROPIC_API_KEY
  if (typeof key === 'string' && key.trim() !== '') {
    return { 'x-api-key': key.trim() }
  }
  return {}
}

function jsonHeaders(): HeadersInit {
  return {
    'Content-Type': 'application/json',
    ...anthropicAuthHeaders(),
  }
}

export class ApiError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ApiError'
  }
}

function isNetworkError(error: unknown): boolean {
  if (error instanceof TypeError && error.message === 'Failed to fetch') {
    return true
  }
  if (error instanceof Error && error.message.includes('Failed to fetch')) {
    return true
  }
  return false
}

async function readErrorMessage(res: Response): Promise<string> {
  const text = await res.text()
  if (!text) {
    return `Request failed (${res.status})`
  }
  try {
    const body = JSON.parse(text) as Record<string, unknown>
    const errField = body.error
    const errStr =
      typeof errField === 'string'
        ? errField
        : errField && typeof errField === 'object' && 'message' in errField
          ? String((errField as { message?: unknown }).message ?? '')
          : ''
    const msg =
      (typeof body.message === 'string' && body.message) ||
      errStr ||
      (typeof body.detail === 'string' && body.detail)
    if (
      res.status === 404 &&
      typeof msg === 'string' &&
      /route not found/i.test(msg)
    ) {
      return `${msg} — the request likely hit the wrong server or port. Run \`npm run dev:backend\` and ensure Vite proxies to the same port as \`backend/.env\` (default 3849).`
    }
    return msg || `Request failed (${res.status})`
  } catch {
    return text.slice(0, 200) || `Request failed (${res.status})`
  }
}

async function parseJson<T>(res: Response): Promise<T> {
  const text = await res.text()
  if (!text) {
    return {} as T
  }
  return JSON.parse(text) as T
}

export interface ProjectDto {
  id: string
  name?: string
}

export interface UploadFileResponseDto {
  id: string
  name: string
  type?: string
  mimeType?: string
  status?: 'read' | 'edit'
}

export interface SearchResponseDto {
  results?: SearchResultDto[]
  data?: SearchResultDto[]
}

export interface SearchResultDto {
  id?: string
  title?: string
  actual?: string
  required?: string
  location?: string
  status?: string
}

export function normalizeSearchResult(raw: SearchResultDto, index: number): SearchResult {
  const status =
    raw.status === 'pass' || raw.status === 'fail'
      ? raw.status
      : String(raw.status || '').toLowerCase() === 'pass'
        ? 'pass'
        : 'fail'
  return {
    id: raw.id ?? `result-${index}`,
    title: raw.title ?? 'Untitled',
    actual: raw.actual ?? '—',
    required: raw.required ?? '—',
    location: raw.location ?? '',
    status,
  }
}

function extensionFromName(name: string): string {
  return name.split('.').pop()?.toLowerCase() ?? ''
}

export function mapUploadResponseToProjectFile(
  dto: UploadFileResponseDto,
  fallbackFile?: File,
): ProjectFile {
  const ext = extensionFromName(dto.name)
  let type: ProjectFile['type'] = 'pdf'
  if (ext === 'docx') type = 'docx'
  else if (ext === 'xlsx') type = 'xlsx'
  else if (ext === 'xls') type = 'xls'
  else if (ext === 'csv') type = 'csv'
  else if (dto.type === 'xlsx' || dto.type === 'xls' || dto.type === 'csv' || dto.type === 'docx') {
    type = dto.type
  } else if (dto.type === 'pdf') {
    type = 'pdf'
  }

  const status: ProjectFile['status'] =
    dto.status ?? (type === 'pdf' || type === 'docx' ? 'read' : 'edit')

  return {
    id: dto.id,
    name: dto.name,
    type,
    status,
    file: fallbackFile,
  }
}

function coerceFileType(t: string): ProjectFile['type'] {
  if (t === 'pdf' || t === 'docx' || t === 'xlsx' || t === 'xls' || t === 'csv') {
    return t
  }
  return 'pdf'
}

export async function createProject(name: string): Promise<ProjectDto> {
  let res: Response
  try {
    res = await fetch(`${BASE_URL}/projects`, {
      method: 'POST',
      headers: jsonHeaders(),
      body: JSON.stringify({ name }),
    })
  } catch (e) {
    if (isNetworkError(e)) {
      throw new ApiError(CONNECTION_MESSAGE)
    }
    throw new ApiError(e instanceof Error ? e.message : 'Unknown error')
  }
  if (!res.ok) {
    throw new ApiError(await readErrorMessage(res))
  }
  return parseJson<ProjectDto>(res)
}

export async function listProjects(): Promise<ProjectDto[]> {
  let res: Response
  try {
    res = await fetch(`${BASE_URL}/projects`, {
      headers: anthropicAuthHeaders(),
    })
  } catch (e) {
    if (isNetworkError(e)) {
      throw new ApiError(CONNECTION_MESSAGE)
    }
    throw new ApiError(e instanceof Error ? e.message : 'Unknown error')
  }
  if (!res.ok) {
    throw new ApiError(await readErrorMessage(res))
  }
  const data = await parseJson<ProjectDto[] | { projects?: ProjectDto[] }>(res)
  if (Array.isArray(data)) {
    return data
  }
  if (data && typeof data === 'object' && Array.isArray(data.projects)) {
    return data.projects
  }
  return []
}

export async function listProjectFiles(projectId: string): Promise<ProjectFile[]> {
  let res: Response
  try {
    res = await fetch(
      `${BASE_URL}/files?projectId=${encodeURIComponent(projectId)}`,
      { headers: anthropicAuthHeaders() },
    )
  } catch (e) {
    if (isNetworkError(e)) {
      throw new ApiError(CONNECTION_MESSAGE)
    }
    throw new ApiError(e instanceof Error ? e.message : 'Unknown error')
  }
  if (!res.ok) {
    throw new ApiError(await readErrorMessage(res))
  }
  const rows = await parseJson<{ id: string; name: string; type: string; status: string }[]>(res)
  if (!Array.isArray(rows)) {
    return []
  }
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    type: coerceFileType(r.type),
    status: r.status === 'edit' ? 'edit' : 'read',
  }))
}

export async function uploadFile(projectId: string, file: File): Promise<UploadFileResponseDto> {
  const formData = new FormData()
  formData.append('projectId', projectId)
  formData.append('file', file)

  let res: Response
  try {
    res = await fetch(`${BASE_URL}/files/upload`, {
      method: 'POST',
      headers: anthropicAuthHeaders(),
      body: formData,
    })
  } catch (e) {
    if (isNetworkError(e)) {
      throw new ApiError(CONNECTION_MESSAGE)
    }
    throw new ApiError(e instanceof Error ? e.message : 'Unknown error')
  }
  if (!res.ok) {
    throw new ApiError(await readErrorMessage(res))
  }
  const json = await parseJson<UploadFileResponseDto | { file?: UploadFileResponseDto; data?: UploadFileResponseDto }>(
    res,
  )
  if ('file' in json && json.file) {
    return json.file
  }
  if ('data' in json && json.data) {
    return json.data
  }
  return json as UploadFileResponseDto
}

export function uploadFileWithProgress(
  projectId: string,
  file: File,
  onProgress?: (percent: number) => void,
): Promise<UploadFileResponseDto> {
  if (!onProgress) {
    return uploadFile(projectId, file)
  }

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    const url = `${BASE_URL}/files/upload`

    xhr.open('POST', url)
    const auth = anthropicAuthHeaders()
    for (const [h, v] of Object.entries(auth)) {
      xhr.setRequestHeader(h, v)
    }
    xhr.responseType = 'json'

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress(Math.round((event.loaded / event.total) * 100))
      }
    }

    xhr.onerror = () => {
      reject(new ApiError(CONNECTION_MESSAGE))
    }

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const body = xhr.response as
            | UploadFileResponseDto
            | { file?: UploadFileResponseDto; data?: UploadFileResponseDto }
          if (body && typeof body === 'object' && 'file' in body && body.file) {
            resolve(body.file)
            return
          }
          if (body && typeof body === 'object' && 'data' in body && body.data) {
            resolve(body.data)
            return
          }
          resolve(body as UploadFileResponseDto)
        } catch {
          reject(new ApiError('Invalid upload response'))
        }
        return
      }
      const text = typeof xhr.responseText === 'string' ? xhr.responseText : ''
      let message = `Request failed (${xhr.status})`
      if (text) {
        try {
          const parsed = JSON.parse(text) as Record<string, unknown>
          const errStr =
            typeof parsed.error === 'string' ? parsed.error : ''
          message =
            (typeof parsed.message === 'string' && parsed.message) ||
            errStr ||
            message
          if (
            xhr.status === 404 &&
            typeof message === 'string' &&
            /route not found/i.test(message)
          ) {
            message = `${message} — check that \`npm run dev:backend\` is running and Vite proxy matches backend/.env (default port 3849).`
          }
        } catch {
          message = text.slice(0, 200)
        }
      }
      reject(new ApiError(message))
    }

    const formData = new FormData()
    formData.append('projectId', projectId)
    formData.append('file', file)
    xhr.send(formData)
  })
}

export async function getFileContent(fileId: string): Promise<string> {
  let res: Response
  try {
    res = await fetch(`${BASE_URL}/files/${encodeURIComponent(fileId)}/content`, {
      headers: anthropicAuthHeaders(),
    })
  } catch (e) {
    if (isNetworkError(e)) {
      throw new ApiError(CONNECTION_MESSAGE)
    }
    throw new ApiError(e instanceof Error ? e.message : 'Unknown error')
  }
  if (!res.ok) {
    throw new ApiError(await readErrorMessage(res))
  }
  const contentType = res.headers.get('content-type') ?? ''
  if (contentType.includes('application/json')) {
    const json = await parseJson<{ content?: string; text?: string }>(res)
    return json.content ?? json.text ?? JSON.stringify(json)
  }
  return res.text()
}

export async function searchDocuments(projectId: string, query: string): Promise<SearchResult[]> {
  let res: Response
  try {
    res = await fetch(`${BASE_URL}/search`, {
      method: 'POST',
      headers: jsonHeaders(),
      body: JSON.stringify({ projectId, query }),
    })
  } catch (e) {
    if (isNetworkError(e)) {
      throw new ApiError(CONNECTION_MESSAGE)
    }
    throw new ApiError(e instanceof Error ? e.message : 'Unknown error')
  }
  if (!res.ok) {
    throw new ApiError(await readErrorMessage(res))
  }
  const json = await parseJson<SearchResponseDto | SearchResultDto[]>(res)
  const rawList: SearchResultDto[] = Array.isArray(json) ? json : json.results ?? json.data ?? []
  return rawList.map((item, i) => normalizeSearchResult(item, i))
}

export async function applyEdit(
  fileId: string,
  cellRef: string,
  newValue: string,
  reason: string,
): Promise<void> {
  let res: Response
  try {
    res = await fetch(`${BASE_URL}/edits`, {
      method: 'POST',
      headers: jsonHeaders(),
      body: JSON.stringify({ fileId, cellRef, newValue, reason }),
    })
  } catch (e) {
    if (isNetworkError(e)) {
      throw new ApiError(CONNECTION_MESSAGE)
    }
    throw new ApiError(e instanceof Error ? e.message : 'Unknown error')
  }
  if (!res.ok) {
    throw new ApiError(await readErrorMessage(res))
  }
}

export async function getVersions(fileId: string): Promise<FileVersion[]> {
  let res: Response
  try {
    res = await fetch(`${BASE_URL}/versions/${encodeURIComponent(fileId)}`, {
      headers: anthropicAuthHeaders(),
    })
  } catch (e) {
    if (isNetworkError(e)) {
      throw new ApiError(CONNECTION_MESSAGE)
    }
    throw new ApiError(e instanceof Error ? e.message : 'Unknown error')
  }
  if (!res.ok) {
    throw new ApiError(await readErrorMessage(res))
  }
  const json = await parseJson<FileVersion[] | { versions?: FileVersion[]; data?: FileVersion[] }>(res)
  if (Array.isArray(json)) {
    return json
  }
  if (json && typeof json === 'object') {
    if (Array.isArray(json.versions)) {
      return json.versions
    }
    if (Array.isArray(json.data)) {
      return json.data
    }
  }
  return []
}
