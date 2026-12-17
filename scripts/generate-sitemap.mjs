// Dijalankan setelah `vite build`: membuat dist/sitemap.xml (termasuk URL proyek) dan dist/robots.txt
import { writeFileSync, existsSync } from "node:fs";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

const site = (process.env.SITE_URL || "").replace(/\/$/, "");
const url = process.env.VITE_SUPABASE_URL;
const key =
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY;
if (!site || !existsSync("dist")) {
  console.log("[sitemap] SITE_URL kosong, dilewati.");
  process.exit(0);
}

let projects = [];
if (url && key) {
  try {
    const r = await fetch(
      `${url}/rest/v1/projects?select=slug,updated_at&published=eq.true`,
      {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
      },
    );
    if (r.ok) projects = await r.json();
  } catch (e) {
    console.log("[sitemap] gagal mengambil proyek:", e.message);
  }
}
const urls = ["", "/about", "/projects", "/contact", "/guestbook"]
  .map((p) => `<url><loc>${site}${p}</loc></url>`)
  .concat(
    projects.map(
      (p) =>
        `<url><loc>${site}/projects/${p.slug}</loc><lastmod>${(p.updated_at || "").slice(0, 10)}</lastmod></url>`,
    ),
  );
writeFileSync(
  "dist/sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`,
);
writeFileSync(
  "dist/robots.txt",
  `User-agent: *\nDisallow: /admin\nSitemap: ${site}/sitemap.xml\n`,
);
console.log(`[sitemap] ${urls.length} URL ditulis.`);
