const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const siteMediaBase = `${supabaseUrl.replace(/\/$/, '')}/storage/v1/object/public/site-media`;

export function siteMediaUrl(path: string): string {
  const encodedPath = path.replace(/^\/+/, '').split('/').map(encodeURIComponent).join('/');
  return `${siteMediaBase}/${encodedPath}`;
}
