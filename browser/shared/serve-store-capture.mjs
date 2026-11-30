// Local-only capture stage. It renders built product UI, never ships in the ZIP.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { dirname, extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const browserRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const port = Number(process.env.TEMOTO_CAPTURE_PORT || 4190);
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".woff": "font/woff", ".woff2": "font/woff2" };

function chromeStage(url) {
  const promo = url.searchParams.get("mode") === "promo";
  const ja = url.searchParams.get("lang") === "ja";
  const locale = ja ? "ja" : "en";
  const title = ja ? "5つのツールを、<br>ひとつに。" : "Five tools.<br>One popup.";
  const copy = ja ? "色の取得、画面撮影、CSS検証、<br>動画速度とプロキシの切り替え。" : "Color, capture, CSS inspection,<br>video speed, and proxy switching.";
  return `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><title>temoto — Store capture</title><style>
  @font-face {font-family:Geist;src:url('/brand/Geist-Variable.woff2') format('woff2');font-weight:100 900;font-display:block}
  *{box-sizing:border-box}html,body{margin:0;color-scheme:light;background:#fff;color:#202124;font-family:Geist,-apple-system,BlinkMacSystemFont,sans-serif;-webkit-font-smoothing:antialiased}
  body{width:${promo ? 440 : 1280}px;height:${promo ? 280 : 800}px;overflow:hidden}
  .brand{position:absolute;top:64px;left:72px;display:flex;align-items:center;gap:12px;font-size:28px;font-weight:600;letter-spacing:-.035em}.brand img{width:36px;height:36px}
  .copy{position:absolute;left:72px;top:246px;width:560px}h1{margin:0;font-size:${ja ? 52 : 76}px;font-weight:650;line-height:1.15;letter-spacing:-.045em}p{margin:34px 0 0;font-size:${ja ? 18 : 21}px;line-height:1.7;color:#5f6368}
  .stage{position:absolute;right:72px;top:150px;width:490px;height:500px;display:flex;align-items:center;justify-content:center;border-radius:12px;background:#f1f3f4}
  iframe{display:block;width:360px;height:326px;border:0;border-radius:8px;color-scheme:light}
  footer{position:absolute;left:72px;bottom:63px;color:#5f6368;font-size:14px}
  .promo{width:440px;height:280px;display:flex;align-items:center;justify-content:center;gap:14px}.promo img{width:82px;height:82px}.promo strong{font-size:48px;font-weight:600;line-height:1;letter-spacing:-.045em}
  </style></head><body>${promo ? `<main class="promo"><img src="/brand/toolbar-mark.svg" alt=""><strong>temoto</strong></main>` : `<header class="brand"><img src="/brand/toolbar-mark.svg" alt="">temoto</header><main><section class="copy"><h1>${title}</h1><p>${copy}</p></section><div class="stage"><iframe title="temoto popup" src="/chrome/index.html?lang=${locale}"></iframe></div></main><footer>${ja ? "サンプルページ・プロファイルでの表示" : "Shown with a sample page or profile"}</footer>`}</body></html>`;
}

createServer(async (request, response) => {
  try {
    const url = new URL(request.url, `http://127.0.0.1:${port}`);
    response.setHeader("Cache-Control", "no-store");
    if (url.pathname === "/") {
      response.setHeader("Content-Type", "text/html; charset=utf-8");
      response.end(chromeStage(url));
      return;
    }
    let root, relative;
    if (url.pathname.startsWith("/brand/")) {
      const files = {
        "Geist-Variable.woff2": "temoto-chrome/public/fonts/geist-latin-wght-normal.woff2",
        "toolbar-mark.svg": "temoto-chrome/icons/toolbar.svg",
      };
      root = browserRoot;
      relative = files[url.pathname.slice(7)];
      if (!relative) throw new Error("Unknown brand asset");
    } else {
      root = resolve(browserRoot, "temoto-chrome/dist/client");
      relative = url.pathname.startsWith("/chrome/") ? url.pathname.slice(8) : url.pathname.slice(1);
    }
    const file = resolve(root, decodeURIComponent(relative));
    if (!file.startsWith(root + sep)) throw new Error("Invalid path");
    const body = await readFile(file);
    response.setHeader("Content-Type", types[extname(file)] || "application/octet-stream");
    response.end(body);
  } catch {
    response.writeHead(404);
    response.end("Not found");
  }
}).listen(port, "127.0.0.1", () => console.log(`Store capture stage: http://127.0.0.1:${port}/`));
