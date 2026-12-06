import { createReadStream, existsSync, statSync } from "node:fs";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
import type { ServerResponse } from "node:http";

import { defineConfig, type Plugin } from "vite";

/** On Pages, Studio's web demo and the docs sit beside this site (scripts/build/build-pages.mjs). The dev server has
 * neither, and its fallback would answer `studio/...` with this site's page, whose relative example assets then miss
 * as well. The dev server serves their last builds instead, or says how to make them. */
type Neighbor = { prefix: string; root: string; build: string; name: string };
const NEIGHBORS: Neighbor[] = [
  { prefix: "/studio/", root: "../../apps/studio/dist-demo/", build: "pnpm --filter @ferrum2d/studio build:demo", name: "Ferrum2D Studio" },
  { prefix: "/docs/", root: "../../dist-pages/docs/", build: "pnpm build:pages", name: "Docs" },
];
const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css",
  ".json": "application/json", ".wasm": "application/wasm", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml",
  ".woff2": "font/woff2", ".wav": "audio/wav", ".glb": "model/gltf-binary", ".ktx2": "image/ktx2", ".txt": "text/plain; charset=utf-8",
};

function page(res: ServerResponse, title: string, ko: string, en: string, home = "/"): void {
  res.statusCode = 404;
  res.setHeader("content-type", "text/html; charset=utf-8");
  res.end(`<!doctype html><meta charset="utf-8"><title>${title}</title>
<body style="font:15px/1.6 system-ui;margin:3rem;max-width:40rem">
<h1>${title}</h1>
<p>${ko}</p>
<p lang="en">${en}</p>
<p><a href="${home}">예제 사이트 · Example site</a></p></body>`);
}

function missingBuild(res: ServerResponse, { name, prefix, build }: Neighbor): void {
  page(res, name,
    `Pages 빌드에서는 예제 사이트 옆 <code>${prefix}</code>에 놓입니다. 개발 서버는 마지막 빌드를 보여 주는데, 아직 빌드가 없습니다. 루트에서 <code>${build}</code>를 실행한 뒤 다시 여세요.`,
    `On Pages this sits beside the example site at <code>${prefix}</code>. The dev server shows its last build, and there is none yet. Run <code>${build}</code> at the repository root, then reload.`);
}

/** A page address under a neighbor that its build does not have, such as `/studio/studio/?example=impacts` from before
 * this config served the site there. The site link keeps the query, which the URL parser has already percent-encoded. */
function missingPage(res: ServerResponse, { name, prefix }: Neighbor, search: string): void {
  page(res, name,
    `이 주소에는 페이지가 없습니다. ${name}는 <a href="${prefix}"><code>${prefix}</code></a>에 있습니다.`,
    `There is no page at this address. ${name} is at <a href="${prefix}"><code>${prefix}</code></a>.`,
    `/${search}`);
}

function pagesNeighbors(): Plugin {
  return {
    name: "ferrum-site-pages-neighbors",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = new URL(req.url ?? "/", "http://localhost");
        let path: string;
        try {
          path = decodeURIComponent(url.pathname);
        } catch {
          return next();
        }
        const neighbor = NEIGHBORS.find(({ prefix }) => path === prefix.slice(0, -1) || path.startsWith(prefix));
        if (!neighbor) return next();
        // Relative asset URLs need the trailing slash.
        if (!path.endsWith("/") && path === neighbor.prefix.slice(0, -1)) {
          res.statusCode = 302;
          res.setHeader("location", neighbor.prefix);
          res.end();
          return;
        }
        const root = fileURLToPath(new URL(neighbor.root, import.meta.url));
        if (!existsSync(join(root, "index.html"))) return missingBuild(res, neighbor);
        let file = normalize(join(root, path.slice(neighbor.prefix.length)));
        if (!file.startsWith(root) && file + sep !== root) {
          res.statusCode = 403;
          res.end();
          return;
        }
        if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
        if (!existsSync(file)) {
          if (req.headers.accept?.includes("text/html")) return missingPage(res, neighbor, url.search);
          res.statusCode = 404;
          res.end();
          return;
        }
        res.setHeader("content-type", TYPES[extname(file)] ?? "application/octet-stream");
        createReadStream(file).pipe(res);
      });
    },
  };
}

export default defineConfig({ plugins: [pagesNeighbors()] });
