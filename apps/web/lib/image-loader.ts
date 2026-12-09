/**
 * Loader de next/image (next.config.ts → images.loaderFile). El optimizador de Vercel (/_next/image) tiene
 * cuota mensual en el plan gratuito y al agotarse responde 402 en cada imagen nueva; por eso las fotos del
 * bucket "flyers" van a /img (app/img), que las reduce con sharp y guarda el resultado en Supabase.
 * Sin "use client": también lo llama getImageProps desde componentes de servidor.
 */
const FLYERS = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/flyers/`;
const UNSPLASH = "https://images.unsplash.com/";

export default function imageLoader({ src, width, quality }: { src: string; width: number; quality?: number }) {
  if (src.startsWith(FLYERS)) return `/img/${width}/${src.slice(FLYERS.length)}`;
  // Unsplash ya reduce y convierte en su propio CDN
  if (src.startsWith(UNSPLASH)) {
    const url = new URL(src);
    url.searchParams.set("w", String(width));
    url.searchParams.set("q", String(quality ?? 75));
    url.searchParams.set("auto", "format");
    url.searchParams.set("fit", "max");
    return url.toString();
  }
  // lo demás (archivos de /public, otros dominios) se sirve tal cual
  return src;
}
