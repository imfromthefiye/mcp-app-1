import { createContext } from 'react'
import type { FileVersion, ProjectFile, SearchResult } from '../types'

export interface AppContextValue {
  currentProjectId: string | null
  projectReady: boolean
  projectInitError: string | null
  files: ProjectFile[]
  openTabs: string[]
  activeTabId: string | null
  selectedFileId: string | null
  versions: FileVersion[]
  results: SearchResult[]
  isUploading: boolean
  isSearching: boolean
  searchError: string | null
  openFile: (id: string) => void
  closeTab: (id: string) => void
  setActiveTab: (id: string) => void
  uploadFiles: (files: File[], onProgress?: (percent: number) => void) => Promise<number>
  runSearch: (query: string) => Promise<void>
}

export const AppContext = createContext<AppContextValue | undefined>(undefined)
