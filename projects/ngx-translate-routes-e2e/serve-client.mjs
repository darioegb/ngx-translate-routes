// Serves the client-only build, with index.html for every URL that is not a file.
import express from 'express'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(
  new URL(
    '../../dist/ngx-translate-routes-e2e/client/browser',
    import.meta.url,
  ),
)

express()
  .use(express.static(root))
  .get('*', (_req, res) => res.sendFile('index.html', { root }))
  .listen(process.env.PORT, 'localhost')
