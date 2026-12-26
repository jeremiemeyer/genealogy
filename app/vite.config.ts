import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import { captures } from "./plugins/captures.ts"
import { data } from "./plugins/data.ts"

// Private data: the server only listens on this machine.
const local = { host: "127.0.0.1", port: 5199, strictPort: true, headers: { "Referrer-Policy": "no-referrer" } }

export default defineConfig({
  plugins: [react(), data(), captures()],
  server: local,
  preview: local,
  worker: { format: "es" },
  build: { chunkSizeWarningLimit: 1200 },
})
