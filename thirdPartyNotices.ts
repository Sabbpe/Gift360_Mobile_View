import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import type { Plugin } from "vite";

// Read only packages represented in emitted JS, including lazy-loaded chunks.
export function thirdPartyNotices(): Plugin {
  return {
    name: "third-party-notices",
    apply: "build",
    generateBundle(_, bundle) {
      const packages = new Map<string, string>();
      for (const chunk of Object.values(bundle)) {
        if (chunk.type !== "chunk") continue;
        for (const id of Object.keys(chunk.modules)) {
          const path = id.replace(/^\0/, "").replaceAll("\\", "/");
          const index = path.lastIndexOf("/node_modules/");
          if (index < 0) continue;
          const parts = path.slice(index + "/node_modules/".length).split("/");
          const name = parts.slice(0, parts[0].startsWith("@") ? 2 : 1).join("/");
          const dir = resolve(path.slice(0, index), "node_modules", name);
          if (packages.has(dir)) continue;
          const manifest = join(dir, "package.json");
          if (!existsSync(manifest)) this.error("Missing package metadata for " + name);
          const pkg = JSON.parse(readFileSync(manifest, "utf8"));
          const files = readdirSync(dir, { withFileTypes: true })
            .filter(f => f.isFile() && /^(licen[cs]e|notice|copying|copyright)([.-]|$)/i.test(f.name))
            .map(f => join(dir, f.name)).sort();
          if (!files.some(f => /[\\/](licen[cs]e|copying)/i.test(f))) {
            const extra = name.startsWith("@radix-ui/") ? "radix" :
              name.startsWith("embla-carousel") ? "embla-carousel" : name;
            const fallback = resolve("deploy", "licenses", extra + ".txt");
            if (existsSync(fallback)) files.push(fallback);
            else this.error("Missing license text: " + name);
          }
          // Victory packages D3 and internmap as vendored source with independent notices.
          if (name === "victory-vendor") {
            const vendor = join(dir, "lib-vendor");
            for (const library of readdirSync(vendor).sort()) {
              files.push(join(vendor, library, "LICENSE"));
            }
          }
          packages.set(dir, [pkg.name + "@" + pkg.version + " (" + pkg.license + ")",
            ...files.map(file => {
              const text = readFileSync(file, "utf8").trim();
              if (!text) this.error("Empty notice for " + name);
              return file.includes("lib-vendor") ? file.split(/[\\/]/).at(-2) + "\n" + text : text;
            })].join("\n\n"));
        }
      }
      this.emitFile({ type: "asset", fileName: "THIRD-PARTY-NOTICES.txt",
        source: [...packages.values()].sort().join("\n\n----------------------------------------\n\n") + "\n" });
    },
  };
}
