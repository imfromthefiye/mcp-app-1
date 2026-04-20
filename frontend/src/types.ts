export interface ProjectFile {
  id: string
  name: string
  type: 'pdf' | 'xlsx' | 'xls' | 'csv' | 'docx'
  status: 'read' | 'edit'
  file?: File
}

export interface FileVersion {
  id: string
  version: string
  timestamp: string
  description: string
  isCurrent: boolean
}

export interface SearchResult {
  id: string
  title: string
  actual: string
  required: string
  location: string
  status: 'pass' | 'fail'
}
