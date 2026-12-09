/**
 * Variantes de las fotos del bucket "flyers" que sirve /img (app/img): los anchos que pide next/image y dónde
 * queda guardada cada una. Lo comparten next.config.ts, el loader, la ruta y quien borra fotos.
 */
export const IMAGE_SIZES = [64, 96, 128, 256, 384];
export const DEVICE_SIZES = [640, 828, 1080, 1200, 1920];
export const VARIANT_WIDTHS = [...IMAGE_SIZES, ...DEVICE_SIZES];
export const VARIANT_FORMATS = ["avif", "webp"] as const;
export type VariantFormat = (typeof VARIANT_FORMATS)[number];

/** Bucket público donde se guardan las variantes ya hechas (solo escribe el service_role). */
export const VARIANTS_BUCKET = "flyer-variants";

/** Ruta de una variante: la de la foto original como carpeta, p. ej. uploads/ab/<sha>.jpg/828.avif */
export const variantPath = (path: string, width: number, format: VariantFormat) => `${path}/${width}.${format}`;

/** Todas las variantes posibles de unas fotos, para borrarlas junto con ellas (las que no existan se ignoran). */
export function variantPaths(paths: string[]) {
  return paths.flatMap((p) => VARIANT_WIDTHS.flatMap((w) => VARIANT_FORMATS.map((f) => variantPath(p, w, f))));
}
