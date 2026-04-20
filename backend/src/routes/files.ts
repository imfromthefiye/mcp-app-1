import { Router } from 'express'
import fs from 'node:fs'
import multer from 'multer'
import path from 'node:path'
import { v4 as uuidv4 } from 'uuid'
import { db, uploadsPath } from '../db.js'

const router = Router()

router.get('/', (req, res) => {
  const projectId = (req.query.projectId as string) || ''
  if (!projectId) {
    res.status(400).json({ message: 'projectId query is required' })
    return
  }
  const rows = db
    .prepare(
      `SELECT id, name, type, status FROM files WHERE project_id = ? ORDER BY created_at DESC`,
    )
    .all(projectId) as { id: string; name: string; type: string; status: string }[]
  res.json(rows)
})

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadsPath)
  },
  filename: (_req, file, cb) => {
    const safe = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')
    cb(null, `${uuidv4()}-${safe}`)
  },
})

const upload = multer({ storage })

function inferTypeAndStatus(originalName: string): { type: string; status: string } {
  const ext = path.extname(originalName).toLowerCase().slice(1)
  if (ext === 'pdf' || ext === 'docx') {
    return { type: ext === 'docx' ? 'docx' : 'pdf', status: 'read' }
  }
  if (ext === 'xlsx' || ext === 'xls' || ext === 'csv') {
    return { type: ext || 'xlsx', status: 'edit' }
  }
  return { type: ext || 'bin', status: 'read' }
}

router.post('/upload', upload.single('file'), (req, res) => {
  try {
    const projectId = (req.body?.projectId as string) || ''
    if (!projectId) {
      res.status(400).json({ message: 'projectId is required' })
      return
    }
    const row = db.prepare('SELECT id FROM projects WHERE id = ?').get(projectId) as { id: string } | undefined
    if (!row) {
      res.status(404).json({ message: 'Project not found' })
      return
    }
    const file = req.file
    if (!file) {
      res.status(400).json({ message: 'file is required' })
      return
    }

    const id = uuidv4()
    const { type, status } = inferTypeAndStatus(file.originalname)

    db.prepare(
      `INSERT INTO files (id, project_id, name, disk_path, type, status)
       VALUES (?, ?, ?, ?, ?, ?)`,
    ).run(id, projectId, file.originalname, file.path, type, status)

    res.json({
      id,
      name: file.originalname,
      type,
      status,
    })
  } catch (e) {
    console.error(e)
    res.status(500).json({ message: e instanceof Error ? e.message : 'Upload failed' })
  }
})

router.get('/:id/content', (req, res) => {
  try {
    const row = db
      .prepare('SELECT disk_path, name FROM files WHERE id = ?')
      .get(req.params.id) as { disk_path: string; name: string } | undefined
    if (!row) {
      res.status(404).json({ message: 'File not found' })
      return
    }
    if (!fs.existsSync(row.disk_path)) {
      res.status(404).json({ message: 'File missing on disk' })
      return
    }
    const buf = fs.readFileSync(row.disk_path)
    const isText =
      row.name.endsWith('.csv') || row.name.endsWith('.txt') || row.name.endsWith('.json')
    if (isText) {
      res.type('text/plain').send(buf.toString('utf8'))
      return
    }
    res.json({ content: buf.toString('base64'), encoding: 'base64', name: row.name })
  } catch (e) {
    res.status(500).json({ message: e instanceof Error ? e.message : 'Read failed' })
  }
})

export default router
