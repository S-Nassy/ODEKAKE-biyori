import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("server-renders the completed travel planner", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<html lang="ja">/i);
  assert.match(html, /<title>ジブリも海水浴も神様も！子どもに戻る夏！｜ODEKAKE日和<\/title>/i);
  assert.match(html, /一緒にワクワクしようね♪仲良く盛り上がる二人の夏休み/);
  assert.match(html, /ジブリパーク/);
  assert.match(html, /スポットを追加/);
  assert.match(html, /Googleマップ/);
  assert.match(html, /id="trip-map"/);
  assert.doesNotMatch(html, /codex-preview|Building your site|react-loading-skeleton/i);
});

test("keeps editing, persistence, and map integration in the app", async () => {
  const page = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  const packageJson = await readFile(
    new URL("../package.json", import.meta.url),
    "utf8",
  );

  assert.match(page, /localStorage\.getItem\("odekake-biyori-summer-album-v3"\)/);
  assert.match(page, /localStorage\.setItem\("odekake-biyori-summer-album-v3"/);
  assert.match(page, /function saveSpot\(form: FormData\)/);
  assert.match(page, /function saveEditedPhoto\(\)/);
  assert.match(page, /function addRelatedLink\(\)/);
  assert.match(page, /odekake-cover-photos-v1/);
  assert.match(page, /端末から選択/);
  assert.match(page, /関連記事・ショップ情報/);
  assert.match(page, /function reorder\(targetId: number\)/);
  assert.match(page, /setSpots\(spots\.filter/);
  assert.match(page, /leaflet@1\.9\.4/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);

  await assert.rejects(
    access(new URL("../app/_sites-preview/SkeletonPreview.tsx", import.meta.url)),
  );
});
