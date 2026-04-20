import { Router } from 'express'
import { db } from '../db.js'

const router = Router()

router.get('/:fileId', (req, res) => {
  try {
    const file = db.prepare('SELECT id FROM files WHERE id = ?').get(req.params.fileId) as { id: string } | undefined
    if (!file) {
      res.status(404).json({ message: 'File not found' })
      return
    }
    const rows = db
      .prepare(
        `SELECT id, version, description, timestamp, is_current as isCurrent
         FROM versions WHERE file_id = ? ORDER BY timestamp DESC`,
      )
      .all(req.params.fileId) as {
      id: string
      version: string
      description: string
      timestamp: string
      isCurrent: number
    }[]

    const mapped = rows.map((r) => ({
      id: r.id,
      version: r.version,
      description: r.description,
      timestamp: r.timestamp,
      isCurrent: Boolean(r.isCurrent),
    }))
    res.json(mapped)
  } catch (e) {
    res.status(500).json({ message: e instanceof Error ? e.message : 'Failed to load versions' })
  }
})

export default router
