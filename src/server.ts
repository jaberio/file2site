import express from "express";
import { AddressInfo } from "node:net";
import { basename, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readFile, stat } from "node:fs/promises";
import { renderMarkdown } from "./renderer/markdown.js";
import yaml from "js-yaml";
import { renderHtmlDocument } from "./renderer/html.js";
import { watchFile } from "./watcher.js";
import { openBrowser } from "./utils/openBrowser.js";
import { sanitizeUserHtml } from "./utils/sanitizer.js";
import { RenderError, InvalidCssFileError } from "./errors.js";
import { Logger } from "./utils/logger.js";
import { CSP } from "./constants.js";
import { findAvailablePort } from "./utils/portUtils.js";
import { getLocalIpAddress, getAllLocalIpAddresses, getAllNetworkInterfaces } from "./utils/networkUtils.js";
import { safeResolve } from "./utils/pathValidator.js";

/**
 * Options for rendering files to HTML
 */
export type RenderOptions = {
  /** Whether to include live reload script */
  includeReload: boolean;
  /** Fallback title if none found in content */
  titleFallback: string;
  /** Optional custom CSS content */
  customCss?: string;
  /** Whether to enable dark mode toggle */
  enableDarkMode?: boolean;
};

/**
 * Options for starting the development server
 */
export type ServerOptions = {
  /** Path to the file to serve */
  filePath: string;
  /** Preferred port number (will find alternative if taken) */
  port?: number;
  /** Whether to open browser automatically */
  openBrowser: boolean;
  /** Fallback title for the page */
  titleFallback: string;
  /** Optional custom CSS file path */
  customCssPath?: string;
  /** Whether to enable dark mode toggle */
  enableDarkMode?: boolean;
  /** Custom debounce delay for file watching (ms) */
  debounceDelay?: number;
};

/**
 * Error message constants
 */
const ERROR_MESSAGES = {
  NOT_FOUND: 'Not found',
  CSS_NOT_FOUND: 'CSS file not found',
  JS_NOT_FOUND: 'JS file not found',
} as const;

/**
 * Enhanced cache structure that includes all render-affecting options
 */
type RenderCache = {
  path: string;
  mtime: number;
  html: string;
  customCss?: string;
  enableDarkMode?: boolean;
};

// In-memory cache with proper invalidation
let renderCache: RenderCache | null = null;

// Theme CSS cache for performance
let themeCssCache: string | null = null;

/**
 * Invalidates the render cache
 */
export function invalidateCache(): void {
  renderCache = null;
}

/**
 * Checks if the cache is valid for the given options
 */
function isCacheValid(
  filePath: string,
  mtime: number,
  options: RenderOptions
): boolean {
  return (
    renderCache !== null &&
    renderCache.path === filePath &&
    renderCache.mtime === mtime &&
    renderCache.customCss === options.customCss &&
    renderCache.enableDarkMode === options.enableDarkMode
  );
}

/**
 * Updates the render cache
 */
async function updateCache(
  filePath: string,
  html: string,
  options: RenderOptions
): Promise<void> {
  if (!options.customCss) {
    const stats = await stat(filePath);
    renderCache = {
      path: filePath,
      mtime: stats.mtimeMs,
      html,
      customCss: options.customCss,
      enableDarkMode: options.enableDarkMode,
    };
  }
}

/**
 * Creates render options for HTML document
 */
function createRenderOptions(
  title: string,
  options: RenderOptions,
  themeCss?: string,
  tocHtml?: string
) {
  return {
    title,
    includeReload: options.includeReload,
    themeCss,
    customCss: options.customCss,
    enableDarkMode: options.enableDarkMode,
    tocHtml,
  };
}

export async function renderFileToHtml(
  filePath: string,
  options: RenderOptions
): Promise<string> {
  const extension = getExtension(filePath);

  // Check cache with proper validation
  try {
    const stats = await stat(filePath);
    const mtime = stats.mtimeMs;

    if (isCacheValid(filePath, mtime, options)) {
      Logger.verbose("Using cached render");
      return renderCache!.html;
    }
  } catch (error) {
    Logger.debug("Cache check failed:", error);
  }

  const themeCss = options.includeReload ? undefined : await readThemeCss();

  try {
    const source = await readFile(filePath, "utf8");
    Logger.verbose(`Rendering ${extension} file...`);

    if (extension === ".md") {
      const result = renderMarkdown(source, options.titleFallback);
      const html = renderHtmlDocument(
        result.html,
        createRenderOptions(result.title, options, themeCss, result.toc)
      );
      await updateCache(filePath, html, options);
      return html;
    }

    if (extension === ".json") {
      const pretty = JSON.stringify(JSON.parse(source), null, 2);
      const result = renderMarkdown(`\`\`\`json\n${pretty}\n\`\`\``, options.titleFallback);
      const html = renderHtmlDocument(
        result.html,
        createRenderOptions(result.title, options, themeCss, result.toc)
      );
      await updateCache(filePath, html, options);
      return html;
    }

    if (extension === ".yaml" || extension === ".yml") {
      const parsed = yaml.load(source);
      const pretty = yaml.dump(parsed, { lineWidth: 120 });
      const result = renderMarkdown(`\`\`\`yaml\n${pretty}\n\`\`\``, options.titleFallback);
      const html = renderHtmlDocument(
        result.html,
        createRenderOptions(result.title, options, themeCss, result.toc)
      );
      await updateCache(filePath, html, options);
      return html;
    }

    if (extension === ".txt") {
      const result = renderMarkdown(`\`\`\`text\n${source}\n\`\`\``, options.titleFallback);
      const html = renderHtmlDocument(
        result.html,
        createRenderOptions(result.title, options, themeCss, result.toc)
      );
      await updateCache(filePath, html, options);
      return html;
    }

    // HTML file - sanitize for security
    const sanitized = sanitizeUserHtml(source);
    const title = options.titleFallback || basename(filePath);
    const centered = `<div class=\"html-center\">${sanitized}</div>`;
    const html = renderHtmlDocument(
      centered,
      createRenderOptions(title, options, themeCss)
    );
    await updateCache(filePath, html, options);
    return html;
  } catch (error) {
    Logger.error("Render error:", error);
    return renderHtmlDocument(
      renderErrorBody(error),
      createRenderOptions("Error", options, themeCss)
    );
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
  // Load custom CSS if provided
  let customCss: string | undefined;
  if (options.customCssPath) {
    try {
      customCss = await readFile(options.customCssPath, "utf8");
      Logger.verbose(`Loaded custom CSS from ${options.customCssPath}`);
    } catch (error) {
      throw new InvalidCssFileError(options.customCssPath);
    }
  }

  let currentHtml = await renderFileToHtml(options.filePath, {
    includeReload: true,
    titleFallback: options.titleFallback,
    customCss,
    enableDarkMode: options.enableDarkMode,
  });

  const app = express();
  const clients = new Set<express.Response>();

  // Request logging middleware
  app.use((req, _res, next) => {
    Logger.verbose(`${req.method} ${req.url}`);
    next();
  });

  // Add security headers
  app.use((_req, res, next) => {
    res.setHeader("Content-Security-Policy", CSP.DEFAULT_POLICY);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "SAMEORIGIN");
    res.setHeader("X-XSS-Protection", "1; mode=block");
    next();
  });

  app.get("/", (_req, res) => {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(currentHtml);
  });

  app.get("/theme.css", (_req, res) => {
    res.sendFile(getThemeCssPath());
  });

  // Serve CSS files from public/css directory with path validation
  app.get("/css/:filename", (req, res) => {
    const filename = req.params.filename;

    // Validate file extension
    if (!filename.endsWith('.css')) {
      res.status(404).send(ERROR_MESSAGES.NOT_FOUND);
      return;
    }

    try {
      // Use safe path resolution to prevent traversal
      const cssPath = safeResolve(getPublicDir(), `css/${filename}`);
      res.sendFile(cssPath, (err) => {
        if (err) {
          Logger.debug(`CSS file not found: ${filename}`);
          res.status(404).send(ERROR_MESSAGES.CSS_NOT_FOUND);
        }
      });
    } catch (error) {
      Logger.debug(`Path validation failed for CSS: ${filename}`);
      res.status(404).send(ERROR_MESSAGES.NOT_FOUND);
    }
  });

  // Serve JS files from public/js directory with path validation
  app.get("/js/:filename", (req, res) => {
    const filename = req.params.filename;

    // Validate file extension
    if (!filename.endsWith('.js')) {
      res.status(404).send(ERROR_MESSAGES.NOT_FOUND);
      return;
    }

    try {
      // Use safe path resolution to prevent traversal
      const jsPath = safeResolve(getPublicDir(), `js/${filename}`);
      res.sendFile(jsPath, (err) => {
        if (err) {
          Logger.debug(`JS file not found: ${filename}`);
          res.status(404).send(ERROR_MESSAGES.JS_NOT_FOUND);
        }
      });
    } catch (error) {
      Logger.debug(`Path validation failed for JS: ${filename}`);
      res.status(404).send(ERROR_MESSAGES.NOT_FOUND);
    }
  });

  app.get("/__events", (req, res) => {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders();
    res.write("\n");

    clients.add(res);
    Logger.verbose(`SSE client connected (${clients.size} total)`);

    req.on("close", () => {
      clients.delete(res);
      Logger.verbose(`SSE client disconnected (${clients.size} remaining)`);
    });
  });

  const server = await new Promise<import("node:http").Server>(async (resolve, reject) => {
    // Find available port with retry logic
    const port = await findAvailablePort(options.port);
    Logger.verbose(`Attempting to start server on port ${port}...`);

    const listener = app.listen(port, () => resolve(listener));
    listener.on("error", (error) => reject(error));
  });

  const address = server.address();
  const port = getPortFromAddress(address);
  if (!port) {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    throw new Error("Unable to determine server port.");
  }

  // Get all network interfaces with details
  const networkInterfaces = getAllNetworkInterfaces(false); // Exclude virtual adapters

  // Build URLs
  const localhostUrl = `http://localhost:${port}`;
  let mainUrl = localhostUrl;

  Logger.info(`\nFile2Site running at:`);
  Logger.info(`  ${localhostUrl} (localhost)`);

  // Show only the first physical network interface (if available)
  if (networkInterfaces.length > 0) {
    const primaryInterface = networkInterfaces[0]; // First physical interface
    mainUrl = `http://${primaryInterface.address}:${port}`;
    Logger.info(`  ${mainUrl} (${primaryInterface.name})`);
  }

  if (options.openBrowser) {
    await openBrowser(mainUrl);
  }

  // Race condition prevention for file watcher
  let renderInProgress = false;
  let pendingRender = false;

  const watcher = watchFile(options.filePath, async () => {
    // If a render is already in progress, mark that we need another render
    if (renderInProgress) {
      pendingRender = true;
      return;
    }

    // Process renders until no more are pending
    do {
      renderInProgress = true;
      pendingRender = false;

      try {
        // Invalidate cache on file change
        invalidateCache();
        const nextHtml = await renderFileToHtml(options.filePath, {
          includeReload: true,
          titleFallback: options.titleFallback,
          customCss,
          enableDarkMode: options.enableDarkMode,
        });
        currentHtml = nextHtml;
        Logger.verbose("File changed, notifying clients...");
        for (const client of clients) {
          try {
            client.write("data: reload\n\n");
          } catch (err) {
            Logger.debug("Error notifying client:", err);
          }
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        Logger.error(`Failed to re-render file: ${message}`);
      } finally {
        renderInProgress = false;
      }
    } while (pendingRender);
  }, { stabilityThreshold: options.debounceDelay });

  return {
    url: mainUrl,
    close: async (): Promise<void> => {
      Logger.info("Shutting down server...");

      // Close watcher first
      await watcher.close();

      // Notify and close SSE clients
      for (const client of clients) {
        try {
          client.write("data: shutdown\n\n");
          client.end();
        } catch (err) {
          Logger.debug("Error closing client:", err);
        }
      }
      clients.clear();

      // Close HTTP server with timeout
      await Promise.race([
        new Promise<void>((resolve) => server.close(() => resolve())),
        new Promise<void>((resolve) => setTimeout(resolve, 5000))
      ]);

      Logger.success("Server closed");
    }
  };
}

const moduleDir =
  typeof __dirname === "string" ? __dirname : dirname(fileURLToPath(import.meta.url));

function getPublicDir() {
  return resolve(moduleDir, "../public");
}

function getThemeCssPath() {
  return resolve(moduleDir, "../public/theme.css");
}

async function readThemeCss(): Promise<string | undefined> {
  try {
    if (!themeCssCache) {
      themeCssCache = await readFile(getThemeCssPath(), "utf8");
      Logger.verbose("Theme CSS loaded and cached");
    }
    return themeCssCache;
  } catch (error) {
    Logger.warn("Failed to load theme.css, using linked version");
    return undefined;
  }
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
