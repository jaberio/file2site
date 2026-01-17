import express from "express";
import { AddressInfo } from "node:net";
import { basename, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readFile } from "node:fs/promises";
import { renderMarkdown } from "./renderer/markdown.js";
import yaml from "js-yaml";
import { renderHtmlDocument } from "./renderer/html.js";
import { watchFile } from "./watcher.js";
import { openBrowser } from "./utils/openBrowser.js";

export type RenderOptions = {
  includeReload: boolean;
  titleFallback: string;
};

export type ServerOptions = {
  filePath: string;
  port?: number;
  openBrowser: boolean;
  titleFallback: string;
};

export async function renderFileToHtml(
  filePath: string,
  options: RenderOptions
): Promise<string> {
  const extension = getExtension(filePath);
  const themeCss = options.includeReload ? undefined : await readThemeCss();

  try {
    const source = await readFile(filePath, "utf8");

    if (extension === ".md") {
      const result = renderMarkdown(source, options.titleFallback);
      return renderHtmlDocument(result.html, {
        title: result.title,
        includeReload: options.includeReload,
        themeCss
      });
    }

    if (extension === ".json") {
      const pretty = JSON.stringify(JSON.parse(source), null, 2);
      const result = renderMarkdown(`\`\`\`json\n${pretty}\n\`\`\``, options.titleFallback);
      return renderHtmlDocument(result.html, {
        title: result.title,
        includeReload: options.includeReload,
        themeCss
      });
    }

    if (extension === ".yaml" || extension === ".yml") {
      const parsed = yaml.load(source);
      const pretty = yaml.dump(parsed, { lineWidth: 120 });
      const result = renderMarkdown(`\`\`\`yaml\n${pretty}\n\`\`\``, options.titleFallback);
      return renderHtmlDocument(result.html, {
        title: result.title,
        includeReload: options.includeReload,
        themeCss
      });
    }

    if (extension === ".txt") {
      const result = renderMarkdown(`\`\`\`text\n${source}\n\`\`\``, options.titleFallback);
      return renderHtmlDocument(result.html, {
        title: result.title,
        includeReload: options.includeReload,
        themeCss
      });
    }

    const title = options.titleFallback || basename(filePath);
    const centered = `<div class=\"html-center\">${source}</div>`;
    return renderHtmlDocument(centered, {
      title,
      includeReload: options.includeReload,
      themeCss
    });
  } catch (error) {
    return renderHtmlDocument(renderErrorBody(error), {
      title: "Error",
      includeReload: options.includeReload,
      themeCss
    });
  }
}

function getExtension(filePath: string) {
  const lower = filePath.toLowerCase();
  if (lower.endsWith(".md")) return ".md";
  if (lower.endsWith(".json")) return ".json";
  if (lower.endsWith(".yaml")) return ".yaml";
  if (lower.endsWith(".yml")) return ".yml";
  if (lower.endsWith(".txt")) return ".txt";
  return ".html";
}

export async function startServer(options: ServerOptions): Promise<{
  url: string;
  close: () => Promise<void>;
}> {
  let currentHtml = await renderFileToHtml(options.filePath, {
    includeReload: true,
    titleFallback: options.titleFallback
  });

  const app = express();
  const clients = new Set<express.Response>();

  app.get("/", (_req, res) => {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(currentHtml);
  });

  app.get("/theme.css", (_req, res) => {
    res.sendFile(getThemeCssPath());
  });

  app.get("/__events", (req, res) => {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders();
    res.write("\n");

    clients.add(res);
    req.on("close", () => {
      clients.delete(res);
    });
  });

  const server = await new Promise<import("node:http").Server>((resolve, reject) => {
    const listener = app.listen(options.port ?? 0, () => resolve(listener));
    listener.on("error", (error) => reject(error));
  });

  const address = server.address();
  const port = getPortFromAddress(address);
  if (!port) {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    throw new Error("Unable to determine server port.");
  }

  const url = `http://localhost:${port}`;

  console.log(`File2Site running at ${url}`);
  if (options.openBrowser) {
    await openBrowser(url);
  }

  const watcher = watchFile(options.filePath, async () => {
    try {
      const nextHtml = await renderFileToHtml(options.filePath, {
        includeReload: true,
        titleFallback: options.titleFallback
      });
      currentHtml = nextHtml;
      for (const client of clients) {
        client.write("data: reload\n\n");
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`File2Site: failed to re-render file: ${message}`);
    }
  });

  return {
    url,
    close: async (): Promise<void> => {
      await watcher.close();
      for (const client of clients) {
        client.end();
      }
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  };
}

const moduleDir =
  typeof __dirname === "string" ? __dirname : dirname(fileURLToPath(import.meta.url));

function getThemeCssPath() {
  return resolve(moduleDir, "../public/theme.css");
}

async function readThemeCss() {
  return readFile(getThemeCssPath(), "utf8");
}

function renderErrorBody(error: unknown): string {
  const message =
    error instanceof Error ? error.message : "Unable to read the input file.";
  return `<section class=\"error\"><h1>Unable to render file</h1><p>${message}</p></section>`;
}

function getPortFromAddress(address: string | AddressInfo | null): number | null {
  // server.address() can return a string (pipe), null, or AddressInfo.
  if (!address) {
    return null;
  }
  if (typeof address === "string") {
    return null;
  }
  return address.port ?? null;
}
