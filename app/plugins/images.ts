import { mkdir, readFile, stat, writeFile } from "node:fs/promises"
import { createHash } from "node:crypto"
import { resolve } from "node:path"
import sharp from "sharp"

const CACHE = resolve(import.meta.dirname, "../node_modules/.cache/family-tree-images")

/** `thumb`: small picture for the gallery and the sheets. `full`: every pixel of the original, only lighter to send. */
export type Size = "thumb" | "full"
const QUALITY: Record<Size, number> = { thumb: 70, full: 42 }
const THUMB_HEIGHT = 480

/** A WebP copy of an image of the archives. The original is never modified. Kept until the original changes. */
export async function webp(file: string, size: Size): Promise<Buffer> {
  const { mtimeMs, size: bytes } = await stat(file)
  const key = createHash("sha1")
    .update(`${file}|${mtimeMs}|${bytes}|${size}|${QUALITY[size]}|${THUMB_HEIGHT}`)
    .digest("hex")
  const cached = resolve(CACHE, `${key}.webp`)
  try {
    return await readFile(cached)
  } catch {
    const image = sharp(file).rotate()
    if (size === "thumb") {
      image.resize({ height: THUMB_HEIGHT, withoutEnlargement: true })
    }
    const result = await image.webp({ quality: QUALITY[size] }).toBuffer()
    await mkdir(CACHE, { recursive: true })
    await writeFile(cached, result)
    return result
  }
}
