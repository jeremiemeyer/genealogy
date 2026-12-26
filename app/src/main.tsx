import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { errors } from "virtual:data"
import { DataError } from "./components/DataError"
import "@fontsource-variable/newsreader/opsz.css"
import "@fontsource-variable/newsreader/opsz-italic.css"
import "./global.css"

const root = createRoot(document.getElementById("root")!)
if (errors.length) {
  root.render(<DataError errors={errors} />)
} else {
  const { App } = await import("./App")
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
