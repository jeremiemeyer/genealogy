import { next } from "@vercel/functions"

/**
 * The lock of the online site. It runs before every file, scripts and images included:
 * without the password, the only thing that ever leaves the server is the page that asks for it.
 * Vite doesn't run this file, so there is no password on this machine.
 *
 * SITE_PASSWORD, in the settings of the Vercel project. Without it, everything stays closed.
 * Changing it signs everyone out.
 */
const COOKIE = "__Host-session"
/** The longest a browser keeps a cookie. Every visit starts it again, so the password is asked once per device. */
const DAYS = 400
const MIN_LENGTH = 12
const encoder = new TextEncoder()

const CLOSED = {
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "Referrer-Policy": "same-origin",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
}

const hmacKey = (password: string) =>
  crypto.subtle.importKey("raw", encoder.encode(password), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"])
const toHex = (bytes: ArrayBuffer) => [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, "0")).join("")
const fromHex = (hex: string) => new Uint8Array((hex.match(/../g) ?? []).map(b => parseInt(b, 16)))

/** Both sides are signed first, then compared by `verify`, which takes the same time whatever the answer. */
async function isPassword(given: string, password: string) {
  const key = await hmacKey(password)
  return crypto.subtle.verify(
    "HMAC",
    key,
    await crypto.subtle.sign("HMAC", key, encoder.encode(given)),
    encoder.encode(password),
  )
}

async function newSession(password: string) {
  const until = String(Date.now() + DAYS * 86_400_000)
  return `${until}.${toHex(await crypto.subtle.sign("HMAC", await hmacKey(password), encoder.encode(`session ${until}`)))}`
}

const setCookie = async (password: string) =>
  `${COOKIE}=${await newSession(password)}; Path=/; Max-Age=${DAYS * 86_400}; HttpOnly; Secure; SameSite=Lax`

async function isSession(value: string | undefined, password: string) {
  const [, until, signature] = value?.match(/^(\d{13})\.([0-9a-f]{64})$/) ?? []
  if (!until || !signature || Number(until) < Date.now()) {
    return false
  }
  return crypto.subtle.verify("HMAC", await hmacKey(password), fromHex(signature), encoder.encode(`session ${until}`))
}

const cookie = (request: Request) =>
  request.headers
    .get("cookie")
    ?.split(/;\s*/)
    .find(c => c.startsWith(`${COOKIE}=`))
    ?.slice(COOKIE.length + 1)

/** Self-contained: no script, no font, no image, and nothing that says what the site is about. */
const WORDS = {
  en: { title: "Private access", password: "Password", wrong: "Wrong password.", enter: "Enter" },
  fr: { title: "Accès privé", password: "Mot de passe", wrong: "Mot de passe incorrect.", enter: "Entrer" },
}
const languageOf = (request: Request) => (/^fr\b/i.test(request.headers.get("accept-language") ?? "") ? "fr" : "en")
const page = (language: keyof typeof WORDS, wrong: boolean, w = WORDS[language]) => `<!doctype html>
<html lang="${language}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#f7f6f1">
<link rel="icon" href="data:,">
<title>${w.title}</title>
<style>
* { box-sizing: border-box; margin: 0; }
body { min-height: 100dvh; display: grid; place-items: center; padding: 24px; background: #f7f6f1; color: #26251f; font: 16px/1.5 ui-sans-serif, system-ui, sans-serif; }
form { width: 100%; max-width: 320px; display: grid; gap: 12px; }
h1 { font: 500 28px/1.2 ui-serif, Georgia, serif; margin-bottom: 8px; }
input, button { width: 100%; height: 48px; border-radius: 12px; font: inherit; }
input { padding: 0 14px; border: 1px solid #8b8a7e; background: #fff; color: inherit; }
button { border: 0; background: #2e6a68; color: #fff; font-weight: 600; cursor: pointer; }
:focus-visible { outline: 2px solid #2e6a68; outline-offset: 2px; }
p { color: #a3341f; }
</style>
</head>
<body>
<form method="post">
<h1>${w.title}</h1>
<label for="password">${w.password}</label>
<input id="password" name="password" type="password" autocomplete="current-password" required autofocus${wrong ? ' aria-describedby="wrong" aria-invalid="true"' : ""}>
${wrong ? '<p id="wrong" role="alert">${w.wrong}</p>' : ""}
<button>${w.enter}</button>
</form>
</body>
</html>`

const PAGE_POLICY =
  "default-src 'none'; style-src 'unsafe-inline'; img-src data:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"
const ask = (request: Request, wrong = false) =>
  new Response(page(languageOf(request), wrong), {
    status: 401,
    headers: { ...CLOSED, "Content-Type": "text/html; charset=utf-8", "Content-Security-Policy": PAGE_POLICY },
  })

const isPage = (request: Request) => request.headers.get("accept")?.includes("text/html") ?? false

export default async function middleware(request: Request) {
  const password = process.env.SITE_PASSWORD ?? ""
  if (password.length < MIN_LENGTH) {
    return new Response("Closed", { status: 503, headers: CLOSED })
  }

  if (await isSession(cookie(request), password))
  // Private: kept by this browser only, never by a shared cache.
  {
    return next({
      headers: {
        ...(isPage(request) && { "Set-Cookie": await setCookie(password) }),
        "Cache-Control": "private, no-cache",
        "X-Robots-Tag": "noindex, nofollow",
        "X-Frame-Options": "DENY",
        "X-Content-Type-Options": "nosniff",
      },
    })
  }

  if (request.method === "POST") {
    const given = await request.formData().then(
      form => form.get("password"),
      () => null,
    )
    if (typeof given === "string" && given.length <= 200 && (await isPassword(given, password))) {
      return new Response(null, {
        status: 303,
        headers: { ...CLOSED, Location: "/", "Set-Cookie": await setCookie(password) },
      })
    }
    // Slows down someone who tries passwords one after the other.
    await new Promise(resolve => setTimeout(resolve, 1500))
    return ask(request, true)
  }
  // A script or an image asked for without the session gets no page, only a refusal.
  return isPage(request) ? ask(request) : new Response(null, { status: 401, headers: CLOSED })
}
