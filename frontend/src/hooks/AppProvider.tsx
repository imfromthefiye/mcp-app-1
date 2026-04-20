import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { FileVersion, ProjectFile, SearchResult } from '../types'
import {
  createProject,
  getVersions,
  listProjectFiles,
  searchDocuments,
  uploadFileWithProgress,
} from '../api'
import { AppContext } from './appContext'

const PROJECT_STORAGE_KEY = 'projectId'

export function AppProvider({ children }: { children: ReactNode }) {
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null)
  const [projectReady, setProjectReady] = useState(false)
  const [projectInitError, setProjectInitError] = useState<string | null>(null)
  const [files, setFiles] = useState<ProjectFile[]>([])
  const [openTabs, setOpenTabs] = useState<string[]>([])
  const [activeTabId, setActiveTabId] = useState<string | null>(null)
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null)
  const [versions, setVersions] = useState<FileVersion[]>([])
  const [results, setResults] = useState<SearchResult[]>([])
  const [isUploading, setIsUploading] = useState(false)
  const [isSearching, setIsSearching] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const stored = localStorage.getItem(PROJECT_STORAGE_KEY)
        if (stored) {
          if (!cancelled) {
            setCurrentProjectId(stored)
          }
        } else {
          const project = await createProject('Default Project')
          localStorage.setItem(PROJECT_STORAGE_KEY, project.id)
          if (!cancelled) {
            setCurrentProjectId(project.id)
          }
        }
      } catch (e) {
        const message = e instanceof Error ? e.message : 'Failed to initialize project'
        if (!cancelled) {
          setProjectInitError(message)
        }
      } finally {
        if (!cancelled) {
          setProjectReady(true)
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const refreshFiles = useCallback(async () => {
    if (!currentProjectId) {
      return
    }
    const list = await listProjectFiles(currentProjectId)
    setFiles(list)
  }, [currentProjectId])

  useEffect(() => {
    if (!currentProjectId || !projectReady) {
      return
    }
    void refreshFiles().catch(() => {
      setFiles([])
    })
  }, [currentProjectId, projectReady, refreshFiles])

  useEffect(() => {
    if (!selectedFileId) {
      setVersions([])
      return
    }
    let cancelled = false
    ;(async () => {
      try {
        const v = await getVersions(selectedFileId)
        if (!cancelled) {
          setVersions(v)
        }
      } catch {
        if (!cancelled) {
          setVersions([])
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [selectedFileId])

  const openFile = useCallback((id: string) => {
    setSelectedFileId(id)
    setActiveTabId(id)
    setOpenTabs((prev) => (prev.includes(id) ? prev : [...prev, id]))
  }, [])

  const setActiveTab = useCallback((id: string) => {
    setActiveTabId(id)
    setSelectedFileId(id)
  }, [])

  const closeTab = useCallback(
    (id: string) => {
      setOpenTabs((prevTabs) => {
        const closingIndex = prevTabs.indexOf(id)
        const nextTabs = prevTabs.filter((tabId) => tabId !== id)

        if (activeTabId !== id) {
          return nextTabs
        }

        const nextActiveId =
          closingIndex > 0 ? prevTabs[closingIndex - 1] : nextTabs[0] ?? null
        setActiveTabId(nextActiveId)
        setSelectedFileId(nextActiveId)
        return nextTabs
      })
    },
    [activeTabId],
  )

  const uploadFiles = useCallback(
    async (incomingFiles: File[], onProgress?: (percent: number) => void) => {
      if (!currentProjectId) {
        throw new Error('Project not ready')
      }
      setIsUploading(true)
      try {
        const total = incomingFiles.length
        if (total === 0) {
          return 0
        }
        let uploaded = 0
        for (let i = 0; i < incomingFiles.length; i++) {
          const file = incomingFiles[i]
          await uploadFileWithProgress(currentProjectId, file, (pct) => {
            const overall = Math.round(((i + pct / 100) / total) * 100)
            onProgress?.(overall)
          })
          uploaded++
        }
        await refreshFiles()
        return uploaded
      } finally {
        setIsUploading(false)
        onProgress?.(100)
      }
    },
    [currentProjectId, refreshFiles],
  )

  const runSearch = useCallback(
    async (query: string) => {
      if (!currentProjectId) {
        return
      }
      setIsSearching(true)
      setSearchError(null)
      try {
        const hits = await searchDocuments(currentProjectId, query)
        setResults(hits)
      } catch (e) {
        const message = e instanceof Error ? e.message : 'Search failed'
        setSearchError(message)
        setResults([])
      } finally {
        setIsSearching(false)
      }
    },
    [currentProjectId],
  )

  const value = useMemo(
    () => ({
      currentProjectId,
      projectReady,
      projectInitError,
      files,
      openTabs,
      activeTabId,
      selectedFileId,
      versions,
      results,
      isUploading,
      isSearching,
      searchError,
      openFile,
      closeTab,
      setActiveTab,
      uploadFiles,
      runSearch,
    }),
    [
      currentProjectId,
      projectReady,
      projectInitError,
      files,
      openTabs,
      activeTabId,
      selectedFileId,
      versions,
      results,
      isUploading,
      isSearching,
      searchError,
      openFile,
      closeTab,
      setActiveTab,
      uploadFiles,
      runSearch,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}
