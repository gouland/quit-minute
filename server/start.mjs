import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, isAbsolute, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { handleTmdb } from '../api/tmdb.ts'

const dist = fileURLToPath(new URL('../dist/', import.meta.url))
const index = new URL('../dist/index.html', import.meta.url)
const key = process.env.TMDB_API_KEY?.trim()
const host = process.env.QUIT_MINUTE_HOST || '127.0.0.1'
const port = Number(process.env.QUIT_MINUTE_PORT || 4173)
const allowedOrigin = process.env.TMDB_ALLOWED_ORIGIN?.trim()
const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
}

try {
  await stat(index)
} catch {
  console.error('Build quit-minute with npm run build before starting the server.')
  process.exit(1)
}

const server = createServer(async (request, response) => {
  const send = (status, body, type = 'text/plain; charset=utf-8') => {
    response.writeHead(status, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff' })
    response.end(request.method === 'HEAD' ? undefined : body)
  }

  let url
  let path
  try {
    url = new URL(request.url || '/', 'http://localhost')
    path = decodeURIComponent(url.pathname)
  } catch {
    send(400, 'Invalid request path.')
    return
  }

  if (path === '/api/tmdb') {
    if (request.method !== 'GET') {
      send(405, 'Use GET.')
      return
    }
    const requestOrigin = request.headers.origin
    const sameHost = requestOrigin === `http://${request.headers.host}` || requestOrigin === `https://${request.headers.host}`
    const origin = sameHost ? undefined : requestOrigin
    const headers = origin ? { origin } : undefined
    try {
      const result = await handleTmdb(new Request(url, { headers }), key, allowedOrigin)
      const body = Buffer.from(await result.arrayBuffer())
      response.writeHead(result.status, Object.fromEntries(result.headers))
      response.end(body)
    } catch {
      send(502, 'Live movie data is temporarily unavailable.')
    }
    return
  }

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    send(405, 'Use GET or HEAD.')
    return
  }

  const file = path === '/' ? fileURLToPath(index) : resolve(dist, '.' + path)
  const fromRoot = relative(dist, file)
  if (!fromRoot || fromRoot === '..' || fromRoot.startsWith('..' + sep) || isAbsolute(fromRoot)) {
    send(404, 'Not found.')
    return
  }

  try {
    if (file === fileURLToPath(index)) {
      const html = await readFile(index, 'utf8')
      send(200, key ? html.replace('</head>', '<meta name="quit-minute-tmdb" content="/api/tmdb"></head>') : html, contentTypes['.html'])
    } else {
      send(200, await readFile(file), contentTypes[extname(file)] || 'application/octet-stream')
    }
  } catch {
    send(404, 'Not found.')
  }
})

server.listen(port, host, () => {
  console.log(`quit-minute listening on http://${host}:${port}`)
  if (!key) console.log('Manual logging is available. Set TMDB_API_KEY to enable automatic search.')
})
