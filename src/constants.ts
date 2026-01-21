/**
 * Application-wide constants for File2Site
 */

/**
 * Supported file extensions
 */
export const SUPPORTED_EXTENSIONS = [".md", ".html", ".json", ".yaml", ".yml", ".txt"] as const;

/**
 * Default file watching configuration
 */
export const FILE_WATCH = {
  /** Stability threshold in milliseconds before triggering change event */
  STABILITY_THRESHOLD: 80,
  /** Polling interval in milliseconds for file changes */
  POLL_INTERVAL: 10,
} as const;

/**
 * Server configuration defaults
 */
export const SERVER = {
  /** Minimum port number */
  MIN_PORT: 1024,
  /** Maximum port number */
  MAX_PORT: 65535,
  /** Default port range start for auto-selection */
  PORT_RANGE_START: 3000,
  /** Default port range end for auto-selection */
  PORT_RANGE_END: 3100,
  /** Maximum port retry attempts */
  MAX_PORT_RETRIES: 20,
} as const;

/**
 * Content Security Policy configuration
 */
export const CSP = {
  DEFAULT_POLICY: [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net",
    "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net",
    "img-src 'self' data: https:",
    "font-src 'self' data: https://cdn.jsdelivr.net",
    "connect-src 'self'",
  ].join("; "),
} as const;

/**
 * Export configuration
 */
export const EXPORT = {
  /** File extension for exported HTML files */
  HTML_EXTENSION: ".html",
  /** Suffix for non-markdown file exports */
  HTML_SUFFIX: ".file2site.html",
  /** PDF export timeout in milliseconds */
  PDF_TIMEOUT: 30000,
} as const;

/**
 * Markdown rendering configuration
 */
export const MARKDOWN = {
  /** TOC marker pattern */
  TOC_MARKER: /^(\[toc\]|\[\[toc\]\])$/im,
  /** Heading levels to include in TOC */
  TOC_LEVELS: [1, 2, 3],
  /** All heading levels for anchor generation */
  ANCHOR_LEVELS: [1, 2, 3, 4, 5, 6],
} as const;

/**
 * Logging levels
 */
export enum LogLevel {
  ERROR = 0,
  WARN = 1,
  INFO = 2,
  VERBOSE = 3,
  DEBUG = 4,
}

export { LogLevel as default };

/**
 * Performance cache configuration
 */
export const CACHE = {
  /** Enable content caching */
  ENABLED: true,
  /** Maximum cache size in items */
  MAX_SIZE: 100,
} as const;
