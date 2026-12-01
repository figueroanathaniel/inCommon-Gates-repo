import { createHash } from "node:crypto"
import { readFileSync, readdirSync } from "node:fs"
import path from "node:path"
import type { Plugin } from "vite"

// Stamp the document itself so even a sleeping or previously offline tab knows
// which release it actually opened before its first successful network check.
export function academyRelease(): Plugin {
  return {
    name: "academy-release",
    apply: "build",
    enforce: "post",
    generateBundle: {
      order: "post",
      handler(_options, bundle) {
        const entry = bundle["index.html"]
        if (entry?.type !== "asset" || typeof entry.source !== "string") this.error("Missing Academy document")
        const hash = createHash("sha256")
        const add = (name: string, data: string | Uint8Array) => {
          hash.update(name).update("\0").update(createHash("sha256").update(data).digest())
        }
        for (const name of Object.keys(bundle).sort()) {
          const file = bundle[name]
          add(name, file.type === "chunk" ? file.code : file.source)
        }
        const publicDir = path.resolve(import.meta.dirname, "../public")
        for (const file of readdirSync(publicDir, { recursive: true, withFileTypes: true })
          .filter(file => file.isFile()).map(file => path.relative(publicDir, path.join(file.parentPath, file.name))).sort()) {
          add(file, readFileSync(path.join(publicDir, file)))
        }
        const client = readFileSync(path.join(import.meta.dirname, "site-update.js"))
        const clientHash = createHash("sha256").update(client).digest("hex").slice(0, 20)
        const clientFile = `assets/site-update-${clientHash}.js`
        this.emitFile({ type: "asset", fileName: clientFile, source: client })
        add(clientFile, client)
        const version = hash.digest("hex").slice(0, 20)
        entry.source = entry.source.replace("</head>", `<script defer src="/bazi/${clientFile}" data-release="${version}" data-manifest="/bazi/release.json"></script>\n  </head>`)
        this.emitFile({ type: "asset", fileName: "release.json", source: JSON.stringify({ version, client: clientFile }) + "\n" })
      },
    },
  }
}
