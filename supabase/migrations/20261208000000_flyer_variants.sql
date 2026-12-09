-- Variantes reducidas de las fotos del bucket "flyers" (AVIF/WebP por ancho). Las hace y las guarda la ruta /img
-- de la web con el service_role, en lugar del optimizador de imágenes de Vercel (su cuota gratuita se agota y
-- las fotos nuevas responden 402). Lectura pública por URL; nadie más escribe, así que no lleva políticas.
-- Vaciar el bucket es seguro: cada variante se vuelve a hacer la siguiente vez que la piden.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('flyer-variants', 'flyer-variants', true, 5242880, array['image/avif','image/webp'])
on conflict (id) do nothing;
