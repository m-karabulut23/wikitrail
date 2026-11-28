import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { resolve, extname, sep } from "node:path";
import { getArticle, searchArticles } from "./wikipedia.js";

const publicDirectory = resolve(
  fileURLToPath(new URL("../public/", import.meta.url)),
);
const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
};

export function createApp({
  search = searchArticles,
  article = getArticle,
} = {}) {
  return createServer(async (request, response) => {
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; img-src 'self' https://upload.wikimedia.org; style-src 'self'; script-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
    );
    const send = (status, value) => {
      response.writeHead(status, { "Content-Type": "application/json" });
      response.end(JSON.stringify(value));
    };
    try {
      if (request.method !== "GET")
        return send(405, { error: "Only GET requests are supported." });
      const url = new URL(request.url, "http://localhost");
      if (url.pathname.startsWith("/api/")) {
        if (!["/api/search", "/api/article"].includes(url.pathname))
          return send(404, { error: "Not found." });
        const input = (
          url.searchParams.get(
            url.pathname.endsWith("search") ? "q" : "title",
          ) || ""
        ).trim();
        if (!input || input.length > 300)
          return send(400, {
            error: "Enter a topic between 1 and 300 characters.",
          });
        try {
          return send(
            200,
            await (url.pathname.endsWith("search")
              ? search(input)
              : article(input)),
          );
        } catch (error) {
          return send(502, { error: error.message });
        }
      }
      const path = resolve(
        publicDirectory,
        "." +
          decodeURIComponent(
            url.pathname === "/" ? "/index.html" : url.pathname,
          ),
      );
      if (!path.startsWith(publicDirectory + sep))
        return send(403, { error: "Forbidden." });
      const content = await readFile(path);
      response.writeHead(200, {
        "Content-Type": types[extname(path)] || "application/octet-stream",
      });
      response.end(content);
    } catch {
      send(404, { error: "Not found." });
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 3000);
  const server = createApp();
  server.on("error", (error) => {
    console.error(`Unable to start WikiTrail: ${error.message}`);
    process.exitCode = 1;
  });
  server.listen(port, "127.0.0.1", () =>
    console.log(`WikiTrail is ready at http://localhost:${port}`),
  );
}
