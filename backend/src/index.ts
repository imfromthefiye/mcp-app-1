import cors from 'cors'
import dotenv from 'dotenv'
import express from 'express'
import { v4 as uuidv4 } from 'uuid'
import { db } from './db.js'
import filesRouter from './routes/files.js'
import searchRouter from './routes/search.js'
import editsRouter from './routes/edits.js'
import versionsRouter from './routes/versions.js'

dotenv.config()

const app = express()
/** Default avoids collisions with other local apps that often bind :3001. */
const port = Number(process.env.PORT) || 3849

app.use(cors())
app.use(express.json())

/** Optional: forward browser-sent Anthropic key to env for this process (dev only). */
app.use((req, _res, next) => {
  const key = req.header('x-api-key')
  if (key && !process.env.ANTHROPIC_API_KEY) {
    process.env.ANTHROPIC_API_KEY = key
  }
  next()
})

app.get('/api/projects', (_req, res) => {
  const rows = db.prepare('SELECT id, name FROM projects ORDER BY created_at DESC').all() as {
    id: string
    name: string
  }[]
  res.json(rows)
})

app.post('/api/projects', (req, res) => {
  const name = (req.body?.name as string) || 'Untitled'
  const id = uuidv4()
  db.prepare('INSERT INTO projects (id, name) VALUES (?, ?)').run(id, name)
  res.status(201).json({ id, name })
})

app.use('/api/files', filesRouter)
app.use('/api/search', searchRouter)
app.use('/api/edits', editsRouter)
app.use('/api/versions', versionsRouter)

app.get('/api/health', (_req, res) => {
  res.json({ ok: true })
})

/** Helpful when someone opens `/api` in the browser instead of `/api/health`. */
app.get('/api', (_req, res) => {
  res.json({
    ok: true,
    name: 'Compliance IDE API',
    health: '/api/health',
    projects: 'GET/POST /api/projects',
  })
})

app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`)
})
