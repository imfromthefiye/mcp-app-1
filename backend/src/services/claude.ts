import Anthropic from '@anthropic-ai/sdk'

export interface ClaudeSearchHit {
  id: string
  title: string
  actual: string
  required: string
  location: string
  status: 'pass' | 'fail'
}

const client = () => {
  const key = process.env.ANTHROPIC_API_KEY
  if (!key) {
    return null
  }
  return new Anthropic({ apiKey: key })
}

/**
 * Ask Claude to return structured compliance-style search hits for the given query and document context.
 */
export async function searchWithClaude(
  query: string,
  documentContext: string,
): Promise<ClaudeSearchHit[]> {
  const anthropic = client()
  if (!anthropic) {
    return mockResults(query)
  }

  const system = `You are a civil / geotechnical compliance assistant. Given a user query and extracted document text, respond with ONLY valid JSON: an array of objects with keys id, title, actual, required, location, status (pass or fail). Use concise engineering values. If nothing matches, return [].`

  const user = `Query: ${query}\n\nDocument excerpts:\n${documentContext.slice(0, 120_000)}`

  /** Snapshot IDs like `claude-3-5-sonnet-20241022` are retired; use current IDs from Anthropic docs. */
  const model = process.env.ANTHROPIC_MODEL ?? 'claude-sonnet-4-6'

  const msg = await anthropic.messages.create({
    model,
    max_tokens: 4096,
    messages: [{ role: 'user', content: user }],
    system,
  })

  const text = msg.content
    .filter((b) => b.type === 'text')
    .map((b) => (b as { type: 'text'; text: string }).text)
    .join('\n')
    .trim()

  const jsonMatch = text.match(/\[[\s\S]*\]/)
  if (!jsonMatch) {
    return []
  }
  try {
    const parsed = JSON.parse(jsonMatch[0]) as unknown
    if (!Array.isArray(parsed)) {
      return []
    }
    return parsed.map((row, i) => normalizeHit(row, i))
  } catch {
    return []
  }
}

function normalizeHit(row: unknown, index: number): ClaudeSearchHit {
  const r = row as Record<string, unknown>
  const statusRaw = String(r.status ?? 'fail').toLowerCase()
  const status: 'pass' | 'fail' = statusRaw === 'pass' ? 'pass' : 'fail'
  return {
    id: String(r.id ?? `hit-${index}`),
    title: String(r.title ?? 'Finding'),
    actual: String(r.actual ?? '—'),
    required: String(r.required ?? '—'),
    location: String(r.location ?? ''),
    status,
  }
}

function mockResults(query: string): ClaudeSearchHit[] {
  const q = query.toLowerCase()
  if (!q.trim()) {
    return []
  }
  return [
    {
      id: 'mock-1',
      title: 'Example finding (no API key)',
      actual: 'N/A',
      required: 'Configure ANTHROPIC_API_KEY in backend/.env',
      location: 'backend/.env',
      status: 'fail',
    },
  ]
}
