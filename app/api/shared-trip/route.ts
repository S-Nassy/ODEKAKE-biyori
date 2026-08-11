import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import postgres from "postgres";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type TripPayload = {
  spots: Array<{ id: number; image?: string }>;
  notebook: { photos?: Array<{ id: number; url: string; caption: string }>; [key: string]: unknown };
  coverPhotos: { hero: string; days: string[] };
  coverPhotoLinks: { hero: string; days: string[] };
};

let schemaReady: Promise<void> | null = null;

function database() {
  const url = process.env.POSTGRES_URL;
  if (!url) throw new Error("データベース接続が設定されていません");
  return postgres(url, { max: 1, prepare: false, ssl: "require" });
}

function ensureSchema() {
  if (!schemaReady) {
    schemaReady = (async () => {
      const sql = database();
      try {
        await sql`
          create table if not exists public.shared_trips (
            id text primary key,
            edit_token_hash text not null,
            data jsonb not null,
            version bigint not null default 1,
            created_at timestamptz not null default now(),
            updated_at timestamptz not null default now()
          )
        `;
        // This table is used only through our server-side API. Keep Supabase's
        // browser-facing anon/authenticated roles completely locked out.
        await sql`alter table public.shared_trips enable row level security`;
        await sql`revoke all privileges on table public.shared_trips from anon, authenticated`;
      } finally {
        await sql.end();
      }
    })().catch((error) => {
      schemaReady = null;
      throw error;
    });
  }
  return schemaReady;
}

function tokenHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function validToken(actual: string, expected: string) {
  const left = Buffer.from(tokenHash(actual));
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
}

function supabaseAdmin() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("写真ストレージが設定されていません");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function uploadDataImage(client: ReturnType<typeof supabaseAdmin>, tripId: string, value?: string) {
  if (!value?.startsWith("data:image/")) return value || "";
  const match = value.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return value;
  const bytes = Buffer.from(match[2], "base64");
  const ext = match[1].includes("png") ? "png" : match[1].includes("webp") ? "webp" : "jpg";
  const name = `${tripId}/${createHash("sha256").update(bytes).digest("hex").slice(0, 24)}.${ext}`;
  const { error } = await client.storage.from("trip-photos").upload(name, bytes, {
    contentType: match[1],
    upsert: true,
  });
  if (error) throw error;
  return client.storage.from("trip-photos").getPublicUrl(name).data.publicUrl;
}

async function normalizePhotos(tripId: string, input: TripPayload): Promise<TripPayload> {
  const client = supabaseAdmin();
  const { error: bucketError } = await client.storage.createBucket("trip-photos", {
    public: true,
    fileSizeLimit: 6 * 1024 * 1024,
    allowedMimeTypes: ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"],
  });
  if (bucketError && !/already exists/i.test(bucketError.message)) throw bucketError;

  const spots = await Promise.all((input.spots || []).map(async (spot) => ({
    ...spot,
    image: await uploadDataImage(client, tripId, spot.image),
  })));
  const album = await Promise.all((input.notebook?.photos || []).map(async (photo) => ({
    ...photo,
    url: await uploadDataImage(client, tripId, photo.url),
  })));
  return {
    ...input,
    spots,
    notebook: { ...input.notebook, photos: album },
    coverPhotos: {
      hero: await uploadDataImage(client, tripId, input.coverPhotos?.hero),
      days: await Promise.all((input.coverPhotos?.days || []).map((photo) => uploadDataImage(client, tripId, photo))),
    },
  };
}

function jsonError(message: string, status = 500) {
  return Response.json({ error: message }, { status });
}

export async function POST(request: Request) {
  try {
    await ensureSchema();
    const body = await request.json() as { data?: TripPayload };
    if (!body.data) return jsonError("共有する旅行データがありません", 400);
    const id = randomBytes(9).toString("base64url");
    const key = randomBytes(24).toString("base64url");
    const data = await normalizePhotos(id, body.data);
    const sql = database();
    try {
      await sql`insert into shared_trips (id, edit_token_hash, data) values (${id}, ${tokenHash(key)}, ${sql.json(data as never)})`;
    } finally {
      await sql.end();
    }
    return Response.json({ id, key, version: 1, data });
  } catch (error) {
    console.error("shared-trip create", error);
    return jsonError("共有の開始に失敗しました。少し待ってからもう一度お試しください");
  }
}

export async function GET(request: Request) {
  try {
    await ensureSchema();
    const url = new URL(request.url);
    const id = url.searchParams.get("id") || "";
    const key = url.searchParams.get("key") || "";
    if (!id || !key) return jsonError("共有リンクが不完全です", 400);
    const sql = database();
    try {
      const rows = await sql`select edit_token_hash, data, version, updated_at from shared_trips where id = ${id} limit 1`;
      const trip = rows[0];
      if (!trip || !validToken(key, String(trip.edit_token_hash))) return jsonError("共有リンクが無効です", 404);
      return Response.json({ id, data: trip.data, version: Number(trip.version), updatedAt: trip.updated_at });
    } finally {
      await sql.end();
    }
  } catch (error) {
    console.error("shared-trip read", error);
    return jsonError("共有旅行を読み込めませんでした");
  }
}

export async function PUT(request: Request) {
  try {
    await ensureSchema();
    const body = await request.json() as { id?: string; key?: string; data?: TripPayload };
    if (!body.id || !body.key || !body.data) return jsonError("保存内容が不完全です", 400);
    const sql = database();
    try {
      const rows = await sql`select edit_token_hash from shared_trips where id = ${body.id} limit 1`;
      if (!rows[0] || !validToken(body.key, String(rows[0].edit_token_hash))) return jsonError("編集権限がありません", 403);
      const data = await normalizePhotos(body.id, body.data);
      const updated = await sql`
        update shared_trips
        set data = ${sql.json(data as never)}, version = version + 1, updated_at = now()
        where id = ${body.id}
        returning version, updated_at
      `;
      return Response.json({ data, version: Number(updated[0].version), updatedAt: updated[0].updated_at });
    } finally {
      await sql.end();
    }
  } catch (error) {
    console.error("shared-trip update", error);
    return jsonError("共有データを保存できませんでした");
  }
}
