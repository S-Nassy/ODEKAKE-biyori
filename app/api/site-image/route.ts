import { NextRequest, NextResponse } from "next/server";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

export const runtime = "nodejs";

function isPrivateAddress(address: string) {
  if (address === "::1" || address.startsWith("fc") || address.startsWith("fd") || address.startsWith("fe80:")) return true;
  if (!address.includes(".")) return false;
  const [a, b] = address.split(".").map(Number);
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
}

async function assertPublicUrl(rawUrl: string) {
  const url = new URL(rawUrl);
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error("http または https のURLを入力してください");
  if (url.username || url.password || url.hostname === "localhost") throw new Error("このURLは使用できません");
  const addresses = isIP(url.hostname) ? [{ address: url.hostname }] : await lookup(url.hostname, { all: true });
  if (!addresses.length || addresses.some(({ address }) => isPrivateAddress(address))) throw new Error("このURLは使用できません");
  return url;
}

function readMeta(html: string, key: string) {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patterns = [
    new RegExp(`<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']+)["'][^>]*>`, "i"),
    new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${escaped}["'][^>]*>`, "i"),
  ];
  return patterns.map((pattern) => html.match(pattern)?.[1]).find(Boolean);
}

async function fetchPublicPage(startUrl: URL) {
  let currentUrl = startUrl;
  for (let redirectCount = 0; redirectCount <= 5; redirectCount += 1) {
    await assertPublicUrl(currentUrl.href);
    const response = await fetch(currentUrl, {
      redirect: "manual",
      signal: AbortSignal.timeout(8000),
      headers: { "user-agent": "ODEKAKE-biyori/1.0 (site image preview)" },
    });
    if (![301, 302, 303, 307, 308].includes(response.status)) return { response, finalUrl: currentUrl };
    const location = response.headers.get("location");
    if (!location) throw new Error("公式サイトの移動先を確認できませんでした");
    currentUrl = await assertPublicUrl(new URL(location, currentUrl).href);
  }
  throw new Error("公式サイトの移動回数が多すぎます");
}

export async function GET(request: NextRequest) {
  try {
    const pageUrl = await assertPublicUrl(request.nextUrl.searchParams.get("url") || "");
    const { response, finalUrl } = await fetchPublicPage(pageUrl);
    if (!response.ok) throw new Error("公式サイトを開けませんでした");
    const contentType = response.headers.get("content-type") || "";
    if (contentType.startsWith("image/")) return NextResponse.json({ imageUrl: finalUrl.href, pageUrl: pageUrl.href });
    const html = (await response.text()).slice(0, 1_500_000);
    const image = readMeta(html, "og:image") || readMeta(html, "twitter:image") || readMeta(html, "twitter:image:src");
    if (!image) throw new Error("この公式サイトには代表画像が設定されていません");
    const imageUrl = await assertPublicUrl(new URL(image.replace(/&amp;/g, "&"), finalUrl).href);
    return NextResponse.json({ imageUrl: imageUrl.href, pageUrl: pageUrl.href });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "画像を読み込めませんでした" }, { status: 400 });
  }
}
