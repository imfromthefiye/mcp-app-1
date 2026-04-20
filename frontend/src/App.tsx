import { Sidebar } from './components/Sidebar/Sidebar'
import { Editor } from './components/Editor/Editor'
import { AIPanel } from './components/AIPanel/AIPanel'
import { useAppContext } from './hooks/useAppContext'

function AppShell() {
  const { projectInitError } = useAppContext()

  return (
    <div
      className="flex h-screen flex-col bg-gray-100 text-gray-900"
      style={{
        fontFamily:
          'Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif',
      }}
    >
      {projectInitError ? (
        <div className="border-b border-red-200 bg-red-50 px-4 py-2 text-center text-sm text-red-800">
          {projectInitError}
        </div>
      ) : null}
      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <Editor />
        <AIPanel />
      </div>
    </div>
  )
}

export default function App() {
  return <AppShell />
}
