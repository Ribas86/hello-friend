import { createFileRoute } from "@tanstack/react-router";
import { loadForSitemap } from "@/lib/cms.functions";
import { getArticles } from "@/lib/articles.functions";
import { getProjects } from "@/lib/projects.functions";
import { getPrivateObjects } from "@/lib/private.functions";
import { baseUrl } from "@/lib/seo.server";
import { MAINTENANCE_DIRECTION } from "@/lib/site";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const base = baseUrl();
        const site = await loadForSitemap();
        const { articles } = await getArticles();
        const projects = await getProjects();
        const privateObjects = await getPrivateObjects();
        const paths = [
          "/",
          "/business",
          "/residential",
          "/private",
          ...privateObjects.map((o) => `/private/${o.slug}`),
          "/services",
          "/maintenance",
          "/objects",
          "/calculator",
          "/prices",
          "/articles",
          "/about",
          "/contacts",
          ...site.directions
            .filter((d) => d.slug !== MAINTENANCE_DIRECTION)
            .map((d) => `/directions/${d.slug}`),
          ...site.services.map((s) => `/services/${s.slug}`),
          ...(projects.length ? ["/projects", ...projects.map((p) => `/projects/${p.slug}`)] : []),
        ];
        // У статей есть дата публикации — отдаём её как lastmod, у остальных страниц даты нет
        const entries: { path: string; lastmod?: string }[] = [
          ...paths.map((path) => ({ path })),
          ...articles.map((a) => ({
            path: `/articles/${a.slug}`,
            ...(a.publishedAt ? { lastmod: a.publishedAt.slice(0, 10) } : {}),
          })),
        ];
        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries
          .map(
            (e) =>
              `  <url><loc>${esc(base + e.path)}</loc>${e.lastmod ? `<lastmod>${e.lastmod}</lastmod>` : ""}</url>`,
          )
          .join("\n")}\n</urlset>\n`;
        return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8" } });
      },
    },
  },
});
