import { createFileRoute } from "@tanstack/react-router";
import { baseUrl, noindex } from "@/lib/seo.server";

export const Route = createFileRoute("/robots.txt")({
  server: {
    handlers: {
      GET: () => {
        const body = noindex()
          ? "User-agent: *\nDisallow: /\n"
          : [
              "User-agent: *",
              "Allow: /",
              "Disallow: /_serverFn/",
              // Яндекс: не обходить дубли страниц с рекламными метками
              "Clean-param: utm_source&utm_medium&utm_campaign&utm_content&utm_term&yclid&gclid&from",
              "",
              `Sitemap: ${baseUrl()}/sitemap.xml`,
              "",
            ].join("\n");
        return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
      },
    },
  },
});
