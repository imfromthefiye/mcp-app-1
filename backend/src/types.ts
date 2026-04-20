export interface ProjectRow {
  id: string
  name: string
  created_at: string
}

export interface FileRow {
  id: string
  project_id: string
  name: string
  disk_path: string
  type: string
  status: string
  created_at: string
}

export interface VersionRow {
  id: string
  file_id: string
  version: string
  description: string
  timestamp: string
  is_current: number
}
