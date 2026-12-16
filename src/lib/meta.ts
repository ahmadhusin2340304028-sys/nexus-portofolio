import { useEffect } from 'react';

function setMeta(attr: 'name' | 'property', key: string, value: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el); }
  el.content = value;
}

/** Metadata per halaman (NFR-06): title, description, Open Graph, robots. */
export function useMeta(title: string, description = '', opts: { noindex?: boolean; image?: string | null } = {}) {
  useEffect(() => {
    const full = `${title} · NEXUS`;
    document.title = full;
    if (description) { setMeta('name', 'description', description); setMeta('property', 'og:description', description); }
    setMeta('property', 'og:title', full);
    setMeta('property', 'og:url', window.location.href);
    if (opts.image) setMeta('property', 'og:image', opts.image);
    setMeta('name', 'robots', opts.noindex ? 'noindex,nofollow' : 'index,follow');
  }, [title, description, opts.noindex, opts.image]);
}
