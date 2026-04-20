import { FolderOpen, X } from 'lucide-react'
import { useAppContext } from '../../hooks/useAppContext'

export function Editor() {
  const { files, openTabs, activeTabId, setActiveTab, closeTab } = useAppContext()

  return (
    <main className="flex h-screen min-w-0 flex-1 flex-col bg-white">
      <div className="flex items-center gap-1 border-b border-gray-200 bg-gray-50 px-3 pt-2">
        {openTabs.map((tabId) => {
          const tabName = files.find((file) => file.id === tabId)?.name ?? tabId
          const isActive = tabId === activeTabId
          return (
            <div
              key={tabId}
              className={`flex items-center gap-2 rounded-t-md border border-b-0 px-3 py-2 text-sm ${
                isActive
                  ? 'border-gray-200 bg-white text-gray-900'
                  : 'border-transparent bg-transparent text-gray-500 hover:text-gray-800'
              }`}
            >
              <button
                type="button"
                onClick={() => setActiveTab(tabId)}
                className="max-w-[180px] truncate text-left"
              >
                {tabName}
              </button>
              <button
                type="button"
                onClick={() => closeTab(tabId)}
                className="rounded p-0.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                aria-label={`Close ${tabName}`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )
        })}
      </div>

      <div className="flex-1 p-8">
        <div className="flex h-full items-center justify-center rounded-md border border-dashed border-gray-300 bg-gray-50">
          {openTabs.length === 0 ? (
            <div className="flex flex-col items-center text-center">
              <FolderOpen className="mb-3 h-14 w-14 text-gray-300" />
              <p className="text-lg font-medium text-gray-600">No file selected</p>
              <p className="mt-1 text-sm text-gray-500">
                Click a file from the sidebar to open it
              </p>
            </div>
          ) : (
            <p className="text-sm text-gray-500">Select a file from the sidebar to begin</p>
          )}
        </div>
      </div>

      <div className="border-t border-gray-200 bg-gray-50 px-4 py-2 text-xs text-gray-600">
        Ready | 0 changes | v1.2
      </div>
    </main>
  )
}
