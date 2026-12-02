import { createServer } from "node:http"
import { readFile, stat } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "dist")
const port = Number(process.env.PORT || 3000)
const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
}

const server = createServer(async (request, response) => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" })
    response.end("Method not allowed")
    return
  }

  let pathname
  try {
    pathname = decodeURIComponent(new URL(request.url || "/", "http://localhost").pathname)
  } catch {
    response.writeHead(400)
    response.end("Bad request")
    return
  }

  let filePath = path.resolve(root, `.${pathname}`)
  if (filePath !== root && !filePath.startsWith(root + path.sep)) {
    response.writeHead(403)
    response.end("Forbidden")
    return
  }

  try {
    const info = await stat(filePath)
    if (info.isDirectory()) filePath = path.join(filePath, "index.html")
    await stat(filePath)
  } catch {
    if (pathname.startsWith("/assets/")) {
      response.writeHead(404)
      response.end("Not found")
      return
    }
    filePath = path.join(root, "index.html")
  }

  try {
    const body = await readFile(filePath)
    const isHtml = path.extname(filePath) === ".html"
    response.writeHead(200, {
      "Content-Type": mimeTypes[path.extname(filePath)] || "application/octet-stream",
      "Cache-Control": isHtml ? "no-cache" : "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
    })
    response.end(request.method === "HEAD" ? undefined : body)
  } catch {
    response.writeHead(404)
    response.end("Not found")
  }
})

server.listen(port, "0.0.0.0", () => {
  console.log(`Nullarch storefront listening on ${port}`)
})
