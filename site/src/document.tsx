import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { renderToString } from "react-dom/server";
import Home from "./page";

const siteURL = "https://temoto.shigoto.dev";
const description =
  "Color Picker, Screenshot, CSS, Video Speed, and simple Proxy switching in one Chrome extension.";
function assetURL(publicDirectory: string, filename: string): string {
  const hash = createHash("sha256")
    .update(readFileSync(join(publicDirectory, filename)))
    .digest("hex")
    .slice(0, 12);
  return `/${filename}?v=${hash}`;
}

function renderDocument(publicDirectory: string, scripts: string[], styles: string[]): string {
  const imageURL = `${siteURL}${assetURL(publicDirectory, "og-temoto.png")}`;
  const markURL = assetURL(publicDirectory, "temoto-mark.svg");
  const faviconURL = assetURL(publicDirectory, "favicon-32.png");
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#202124" media="(prefers-color-scheme: dark)">
<title>temoto</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${siteURL}/">
<link rel="icon" href="${faviconURL}" type="image/png" sizes="32x32">
<link rel="icon" href="${markURL}" type="image/svg+xml" sizes="any">
<meta property="og:title" content="temoto">
<meta property="og:description" content="${description}">
<meta property="og:type" content="website">
<meta property="og:locale" content="en_US">
<meta property="og:url" content="${siteURL}/">
<meta property="og:image" content="${imageURL}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="temoto">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="temoto">
<meta name="twitter:description" content="${description}">
<meta name="twitter:image" content="${imageURL}">
${styles.map((url) => `<link rel="stylesheet" href="${url}">`).join("\n")}
</head>
<body>
<div id="app" data-brand-mark-url="${markURL}">${renderToString(<Home brandMarkUrl={markURL} />)}</div>
${scripts.map((url) => `<script type="module" src="${url}"></script>`).join("\n")}
</body>
</html>
`;
}

// Vite の入口。client.tsx が読む CSS は、Vite がビルド時に <link> として差し込む。
export function renderSiteDocument(publicDirectory: string): string {
  return renderDocument(publicDirectory, ["/src/client.tsx"], []);
}
