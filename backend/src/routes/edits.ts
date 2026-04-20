import { Router } from 'express'

const router = Router()

router.post('/', (req, res) => {
  const { fileId, cellRef, newValue, reason } = req.body ?? {}
  if (!fileId || !cellRef || newValue === undefined) {
    res.status(400).json({ message: 'fileId, cellRef, and newValue are required' })
    return
  }
  // Persist edits in a follow-up iteration; acknowledge for now.
  res.json({ ok: true, fileId, cellRef, newValue, reason: reason ?? '' })
})

export default router
