import { shareCard } from './share-card.mjs';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderPage, comparisons, scenarios, siteUrl } from "../dist-ssr/renderPage.js";

// Cloudflare posts a stable preview alias for non-production branches.
const workersBranch = process.env.WORKERS_CI_BRANCH;
const previewAlias = workersBranch?.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const imageOrigin = process.env.WORKERS_CI === "1" && workersBranch !== "main" && previewAlias
  ? `https://${previewAlias}-youjustneedpostgres.lafdesouza2002.workers.dev`
  : siteUrl;

const output = existsSync("dist/client/index.html") ? "dist/client" : "dist";
const template = readFileSync(resolve(output, "index.html"), "utf8")
  .replace(/<noscript>[\s\S]*?<\/noscript>/, '<noscript><style>#root [style*="opacity:0"]{opacity:1!important;transform:none!important}</style></noscript>');
const escape = (value) => value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

for (const page of [null, ...comparisons]) {
  const path = page?.path ?? "/";
  const cardKey = page ? path.replace(/^\/|\/$/g, "") : "home";
  let html = template
    .replace(/<!-- share-card:start -->[\s\S]*?<!-- share-card:end -->/,
      () => shareCard(cardKey, imageOrigin, escape))
    .replace('<div id="root"></div>', () => `<div id="root">${renderPage(path)}</div>`);
  if (page) {
    const scenario = scenarios.find((entry) => entry.id === page.scenario);
    html = html
      .replace(/<title>[\s\S]*?<\/title>/, `<title>${escape(page.title)} · You Just Need Postgres</title>`)
      .replace(/(name="(?:title|description)"|property="og:(?:title|description)"|name="twitter:(?:title|description)")\s+content="[^"]*"/g, (_match, attr) =>
        `${attr} content="${escape(attr.includes("description") ? scenario.comment : page.title)}"`)
      .replace(/((?:href|content)="https:\/\/youjustneedpostgres\.com)\/"/g, `$1${path}"`)
      .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, () => `<script type="application/ld+json">${JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Article",
        headline: page.title,
        description: scenario.comment,
        url: siteUrl + path,
        author: { "@type": "Person", name: "Lucas Andrade", url: "https://github.com/olucasandrade" },
      })}</script>`);
  }
  const folder = resolve(output, "." + path);
  mkdirSync(folder, { recursive: true });
  writeFileSync(resolve(folder, "index.html"), html);
}
writeFileSync(resolve(output, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${["/", ...comparisons.map((page) => page.path)].map((path) => `  <url><loc>${siteUrl}${path}</loc></url>`).join("\n")}
</urlset>
`);
writeFileSync(resolve(output, "404.html"), '<!doctype html><html lang="en"><meta charset="utf-8"><title>Page not found</title><h1>Page not found</h1><p><a href="/">You Just Need Postgres</a></p></html>\n');
