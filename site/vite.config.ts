import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig, type Plugin } from "vite-plus";
import { renderSiteDocument } from "./src/document.tsx";

// index.html は空の入口にして、ページは React で毎回 HTML に書き出す（画面側は client.tsx が hydrate する）。
// 設定ファイルに取り込んだ側では import.meta が使えないので、public/ の場所は Vite から受け取る。
const renderSite = (): Plugin => {
  let publicDirectory = "";
  return {
    name: "temoto-render-site",
    configResolved(config) {
      publicDirectory = config.publicDir;
    },
    transformIndexHtml: {
      order: "pre",
      async handler(_html, { server }) {
        // 開発サーバーでは、ページの変更を再起動なしで反映するため毎回読み込み直す。
        if (!server) return renderSiteDocument(publicDirectory);
        const document = (await server.ssrLoadModule(
          "/src/document.tsx",
        )) as typeof import("./src/document.tsx");
        return document.renderSiteDocument(publicDirectory);
      },
    },
  };
};

export default defineConfig({
  // テストはビルド結果と元のファイルを確かめるだけなので、Worker を起動しない。
  plugins: process.env.VITEST ? [] : [renderSite(), cloudflare()],
  // デモは browser/ にある拡張のスタイルと計算をそのまま使うので、開発サーバーに site/ の外も読ませる。
  server: { host: "0.0.0.0", port: 8794, fs: { allow: [".."] } },
  // public/ は配るファイルそのもの（第三者ライセンスの文面を含む）なので整形しない。
  fmt: { ignorePatterns: ["public/**"] },
  lint: { options: { typeAware: true, typeCheck: true } },
});
