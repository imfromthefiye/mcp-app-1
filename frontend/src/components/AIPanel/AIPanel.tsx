import { useState } from 'react'
import { Edit, Loader2, MessageSquare, Search, Sparkles } from 'lucide-react'
import { useAppContext } from '../../hooks/useAppContext'

const modeButtons = [
  { label: 'Search', icon: Search },
  { label: 'Edit', icon: Edit },
  { label: 'Chat', icon: MessageSquare },
]

export function AIPanel() {
  const { results, runSearch, isSearching, searchError } = useAppContext()
  const [query, setQuery] = useState('')
  const [hasSearched, setHasSearched] = useState(false)

  const handleRunAnalysis = async () => {
    await runSearch(query)
    setHasSearched(true)
  }

  return (
    <aside className="flex h-screen w-[360px] shrink-0 flex-col border-l border-gray-200 bg-gray-50">
      <div className="border-b border-gray-200 px-5 py-4">
        <div className="mb-3 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-blue-600" />
          <h2 className="text-base font-semibold text-gray-900">AI Assistant</h2>
        </div>

        <div className="mb-3 flex gap-2">
          {modeButtons.map(({ label, icon: Icon }, index) => (
            <button
              key={label}
              type="button"
              className={`flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium ${
                index === 0
                  ? 'bg-blue-100 text-blue-700'
                  : 'bg-white text-gray-600 hover:bg-gray-100'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              handleRunAnalysis()
            }
          }}
          placeholder="Find failures, constraints, requirements..."
          className="mb-3 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm outline-none ring-blue-500/0 transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
        />
        <button
          type="button"
          disabled={isSearching}
          onClick={handleRunAnalysis}
          className="flex w-full items-center justify-center gap-2 rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Run Analysis
        </button>
        {searchError ? (
          <p className="mt-2 text-xs text-red-600">{searchError}</p>
        ) : null}
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {isSearching && results.length === 0 ? (
          <p className="text-center text-sm text-gray-500">Searching…</p>
        ) : null}
        {hasSearched && !isSearching && results.length === 0 && !searchError ? (
          <p className="text-center text-sm text-gray-500">No matches found</p>
        ) : null}
        {results.map((result) => {
          const isFail = result.status === 'fail'
          return (
            <article
              key={result.id}
              className={`rounded-md border border-gray-200 bg-white p-4 shadow-sm ${
                isFail ? 'border-l-4 border-l-red-500' : 'border-l-4 border-l-green-500'
              }`}
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-gray-900">{result.title}</h3>
                <span
                  className={`shrink-0 rounded px-2 py-0.5 text-[10px] font-semibold uppercase ${
                    isFail
                      ? 'bg-red-100 text-red-700'
                      : 'bg-green-100 text-green-700'
                  }`}
                >
                  {isFail ? 'FAIL' : 'PASS'}
                </span>
              </div>
              <p className="text-sm text-gray-700">
                Actual: {result.actual} | Required: {result.required}
              </p>
              <p className="mt-1 text-xs text-gray-500">{result.location}</p>

              {isFail ? (
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    className="rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-xs text-gray-700 hover:bg-gray-100"
                  >
                    Show in File
                  </button>
                  <button
                    type="button"
                    className="rounded-md bg-blue-600 px-2.5 py-1.5 text-xs text-white hover:bg-blue-700"
                  >
                    Suggest Fix
                  </button>
                </div>
              ) : null}
            </article>
          )
        })}
      </div>
    </aside>
  )
}
