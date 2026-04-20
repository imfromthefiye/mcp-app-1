import { Router } from 'express'
import path from 'node:path'
import { db } from '../db.js'
import { searchWithClaude } from '../services/claude.js'
import { extractPdfText } from '../services/pdfExtractor.js'
import { extractExcelText } from '../services/excelExtractor.js'

const router = Router()

async function buildProjectContext(projectId: string): Promise<string> {
  const rows = db
    .prepare('SELECT id, name, disk_path, type FROM files WHERE project_id = ?')
    .all(projectId) as { id: string; name: string; disk_path: string; type: string }[]

  const parts: string[] = []
  for (const r of rows) {
    let text = ''
    const ext = path.extname(r.name).toLowerCase()
    try {
      if (ext === '.pdf') {
        text = await extractPdfText(r.disk_path)
      } else if (['.xlsx', '.xls', '.csv'].includes(ext)) {
        text = await extractExcelText(r.disk_path)
      } else {
        text = `[${r.name}]`
      }
    } catch {
      text = `[Could not read ${r.name}]`
    }
    parts.push(`--- File: ${r.name} (${r.id}) ---\n${text}`)
  }
  return parts.join('\n\n')
}

router.post('/', async (req, res) => {
  try {
    const projectId = (req.body?.projectId as string) || ''
    const query = (req.body?.query as string) || ''
    if (!projectId) {
      res.status(400).json({ message: 'projectId is required' })
      return
    }
    const proj = db.prepare('SELECT id FROM projects WHERE id = ?').get(projectId) as { id: string } | undefined
    if (!proj) {
      res.status(404).json({ message: 'Project not found' })
      return
    }

    const context = await buildProjectContext(projectId)
    const results = await searchWithClaude(query, context)
    res.json({ results })
  } catch (e) {
    console.error(e)
    res.status(500).json({ message: e instanceof Error ? e.message : 'Search failed' })
  }
})

export default router
