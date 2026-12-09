import { after } from "next/server";
import sharp from "sharp";
import { VARIANT_WIDTHS, VARIANTS_BUCKET, variantPath } from "@/lib/image-variants";
import { createServiceClient } from "@/lib/supabase/service";

/**
 * Fotos del bucket "flyers" reducidas al ancho que pide next/image (lib/image-loader.ts): /img/<ancho>/<ruta>.
 * Reemplaza al optimizador de Vercel, cuya cuota gratuita se agota y deja las fotos nuevas en 402.
 * Cada variante se hace una sola vez: queda guardada en el bucket "flyer-variants" y el CDN la sirve desde
 * su caché; un deploy vacía esa caché, pero entonces solo se vuelve a leer lo guardado, sin recodificar.
 * Solo acepta rutas del bucket y los anchos de la configuración: no es un proxy abierto.
 */
const STORAGE = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public`;
const SOURCE = /^[\w-]+(\/[\w.-]+)+\.(jpe?g|png|webp)$/i;

// las rutas llevan el hash del contenido: una misma URL siempre es la misma foto
const CACHE = "public, max-age=31536000, s-maxage=31536000, immutable";

export async function GET(req: Request, { params }: { params: Promise<{ w: string; path: string[] }> }) {
  const { w, path: parts } = await params;
  const width = Number(w);
  const path = parts.join("/");
  if (!VARIANT_WIDTHS.includes(width) || !SOURCE.test(path) || path.includes("..")) {
    return new Response("not found", { status: 404 });
  }

  // AVIF pesa ~25% menos que WebP en los flyers (mucho texto y color plano); WebP queda de respaldo
  const format = (req.headers.get("accept") ?? "").includes("image/avif") ? "avif" : "webp";
  const key = variantPath(path, width, format);
  const headers = { "content-type": `image/${format}`, "cache-control": CACHE, vary: "Accept" };

  const stored = await fetch(`${STORAGE}/${VARIANTS_BUCKET}/${key}`, { cache: "no-store" }).catch(() => null);
  if (stored?.ok) return new Response(stored.body, { headers });

  const original = await fetch(`${STORAGE}/flyers/${path}`, { cache: "no-store" }).catch(() => null);
  if (!original) return new Response("upstream error", { status: 502, headers: { "cache-control": "no-store" } });
  if (!original.ok) return new Response("not found", { status: 404, headers: { "cache-control": "public, max-age=60, s-maxage=60" } });

  let out: Buffer;
  try {
    const img = sharp(Buffer.from(await original.arrayBuffer()), { failOn: "error" })
      .autoOrient()
      .resize({ width, withoutEnlargement: true });
    out = await (format === "avif" ? img.avif({ quality: 55, effort: 3 }) : img.webp({ quality: 75 })).toBuffer();
  } catch (e) {
    // una foto que sharp no puede leer se sigue viendo, sin reducir
    console.error("img:", path, e);
    return new Response(null, { status: 302, headers: { location: `${STORAGE}/flyers/${path}`, "cache-control": "no-store" } });
  }

  after(async () => {
    const sb = createServiceClient();
    if (!sb) return;
    const { error } = await sb.storage.from(VARIANTS_BUCKET).upload(key, out, { contentType: `image/${format}`, cacheControl: "31536000", upsert: true });
    if (error) console.error("img: no se guardó la variante", key, error.message);
  });
  return new Response(new Uint8Array(out), { headers });
}
