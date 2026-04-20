import { type ChangeEvent, useEffect, useRef, useState } from 'react'
import { Clock, FileText, Folder, FolderOpen, Loader2, Table, Upload } from 'lucide-react'
import { Toast } from '../Toast'
import { useAppContext } from '../../hooks/useAppContext'

export function Sidebar() {
  const {
    files,
    selectedFileId,
    openFile,
    versions,
    uploadFiles,
    isUploading,
    projectReady,
    currentProjectId,
    projectInitError,
  } = useAppContext()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [toastMessage, setToastMessage] = useState('')
  const [toastVariant, setToastVariant] = useState<'success' | 'error' | 'neutral'>('neutral')
  const [showToast, setShowToast] = useState(false)
  const [uploadProgress, setUploadProgress] = useState<number | null>(null)

  useEffect(() => {
    if (!showToast) {
      return
    }
    const timeoutId = window.setTimeout(() => {
      setShowToast(false)
    }, 3000)
    return () => {
      window.clearTimeout(timeoutId)
    }
  }, [showToast])

  const handleUploadClick = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files ? Array.from(event.target.files) : []
    event.target.value = ''
    if (selected.length === 0) {
      return
    }
    setUploadProgress(0)
    try {
      const count = await uploadFiles(selected, (pct) => {
        setUploadProgress(pct)
      })
      if (count > 0) {
        setToastMessage(`Uploaded ${count} file${count === 1 ? '' : 's'}`)
        setToastVariant('success')
        setShowToast(true)
      }
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Upload failed'
      setToastMessage(message)
      setToastVariant('error')
      setShowToast(true)
    } finally {
      setUploadProgress(null)
    }
  }

  return (
    <aside className="flex h-screen w-[260px] shrink-0 flex-col border-r border-gray-200 bg-gray-50">
      <div className="border-b border-gray-200 px-5 py-4">
        <h1 className="text-lg font-bold text-gray-900">Compliance IDE</h1>
        <button
          type="button"
          disabled={
            !projectReady ||
            isUploading ||
            !currentProjectId ||
            projectInitError != null
          }
          onClick={handleUploadClick}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isUploading ? (
            <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
          ) : (
            <Upload className="h-4 w-4 shrink-0" />
          )}
          Upload Files
        </button>
        {uploadProgress !== null && isUploading ? (
          <div className="mt-2">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-200">
              <div
                className="h-full bg-blue-600 transition-all duration-150"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
            <p className="mt-1 text-center text-[10px] text-gray-500">{uploadProgress}%</p>
          </div>
        ) : null}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,.xlsx,.xls,.csv,.docx"
          className="hidden"
          onChange={handleFileChange}
        />
      </div>

      <section className="px-4 py-4">
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
          <Folder className="h-4 w-4" />
          <span>Project Files</span>
        </div>

        <div className="space-y-1">
          {files.length === 0 ? (
            <div className="flex flex-col items-center rounded-md border border-dashed border-gray-300 bg-white px-3 py-8 text-center">
              <FolderOpen className="mb-3 h-12 w-12 text-gray-300" />
              <p className="text-sm font-medium text-gray-600">No files uploaded</p>
              <p className="mt-1 text-xs text-gray-500">Click Upload Files to get started</p>
            </div>
          ) : (
            files.map((file) => {
              const isSelected = file.id === selectedFileId
              const isEditable = file.status === 'edit'
              return (
                <button
                  key={file.id}
                  type="button"
                  onClick={() => openFile(file.id)}
                  className={`flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-left transition ${
                    isSelected
                      ? 'border-l-4 border-blue-500 bg-blue-50 pl-1'
                      : 'hover:bg-gray-100'
                  }`}
                >
                  {file.type === 'xlsx' || file.type === 'xls' || file.type === 'csv' ? (
                    <Table className="h-4 w-4 text-gray-600" />
                  ) : (
                    <FileText className="h-4 w-4 text-gray-600" />
                  )}
                  <span className="flex-1 truncate text-sm text-gray-800">{file.name}</span>
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] font-semibold uppercase ${
                      isEditable
                        ? 'bg-green-100 text-green-700'
                        : 'bg-gray-200 text-gray-600'
                    }`}
                  >
                    {isEditable ? 'EDIT' : 'READ'}
                  </span>
                </button>
              )
            })
          )}
        </div>
      </section>

      <section className="mt-2 border-t border-gray-200 px-4 py-4">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
          Version History
        </h2>
        <div className="space-y-2">
          {versions.length === 0 ? (
            <p className="text-xs text-gray-500">No versions for this file.</p>
          ) : (
            versions.map((version) => (
              <div
                key={version.id}
                className="rounded-md border border-gray-200 bg-white px-3 py-2 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-gray-800">
                      {version.version} - {version.description}
                    </p>
                    <p className="mt-1 flex items-center gap-1 text-xs text-gray-500">
                      <Clock className="h-3 w-3" />
                      <span>{version.timestamp}</span>
                    </p>
                  </div>
                  {version.isCurrent ? (
                    <span className="rounded bg-blue-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-blue-700">
                      Current
                    </span>
                  ) : null}
                </div>
              </div>
            ))
          )}
        </div>
      </section>
      <Toast message={toastMessage} visible={showToast} variant={toastVariant} />
    </aside>
  )
}
