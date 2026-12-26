import { createReadStream, statSync } from "node:fs"
import { extname, resolve, sep } from "node:path"
import type { Connect, Plugin } from "vite"
import { TREE as ROOT } from "../../tools/paths.mjs"
import { compiled } from "./data.ts"
import { webp } from "./images.ts"

const FOLDERS = ["captures", "documents"]
const TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
}

/** The file behind an address such as /captures/x.jpg. Throws outside the two folders. */
function original(path: string): string {
  const file = resolve(ROOT, `.${path}`)
  if (
    !FOLDERS.some(folder => file.startsWith(resolve(ROOT, folder) + sep)) ||
    !TYPES[extname(file).toLowerCase()] ||
    !statSync(file).isFile()
  ) {
    throw new Error("refused")
  }
  return file
}

/**
 * The images of captures/ and documents/ in the tree.
 * On this machine: the originals, without copying them, and their thumbnails made on request.
 * In a build: only the images the tree uses, as WebP, under /images (every pixel) and /thumbs.
 */
export function captures(): Plugin {
  const serve: Connect.NextHandleFunction = (req, res, next) => {
    const path = decodeURIComponent((req.url ?? "").split("?")[0] ?? "")
    const thumb = path.startsWith("/thumbs/")
    if (!thumb && !FOLDERS.some(d => path.startsWith(`/${d}/`))) {
      return next()
    }
    const missing = () => {
      res.statusCode = 404
      res.end("Image not found")
    }
    try {
      const file = original(thumb ? path.slice("/thumbs".length).replace(/\.webp$/, "") : path)
      res.setHeader("Cache-Control", "no-cache")
      if (thumb) {
        webp(file, "thumb").then(image => {
          res.setHeader("Content-Type", "image/webp")
          res.end(image)
        }, missing)
        return
      }
      res.setHeader("Content-Type", TYPES[extname(file).toLowerCase()]!)
      res.setHeader("Content-Length", statSync(file).size)
      createReadStream(file).pipe(res)
    } catch {
      missing()
    }
  }
  return {
    name: "captures",
    configureServer: server => void server.middlewares.use(serve),
    async generateBundle() {
      const { data } = await compiled()
      const used = new Set(
        data.DOCUMENTS.flatMap(d => [d.image, ...(d.pages ?? []).map(p => p.image)]).filter(p => p !== undefined),
      )
      // A few at a time: each one takes seconds the first time, then comes from the cache.
      const queue = [...used]
      const worker = async () => {
        for (let path = queue.pop(); path; path = queue.pop()) {
          const address = path.replace(/^\.\.\//, "")
          const file = original(`/${address}`)
          this.emitFile({ type: "asset", fileName: `images/${address}.webp`, source: await webp(file, "full") })
          this.emitFile({ type: "asset", fileName: `thumbs/${address}.webp`, source: await webp(file, "thumb") })
        }
      }
      await Promise.all(Array.from({ length: 4 }, worker))
    },
  }
}
