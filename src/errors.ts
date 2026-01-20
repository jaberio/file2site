/**
 * Custom error classes for File2Site
 */

/**
 * Base error class for all File2Site errors
 */
export class File2SiteError extends Error {
  constructor(message: string) {
    super(message);
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Thrown when a file is not found
 */
export class FileNotFoundError extends File2SiteError {
  constructor(public filePath: string) {
    super(`File not found: ${filePath}`);
  }
}

/**
 * Thrown when a path is a directory instead of a file
 */
export class IsDirectoryError extends File2SiteError {
  constructor(public filePath: string) {
    super(`Path is a directory, not a file: ${filePath}`);
  }
}

/**
 * Thrown when a file extension is not supported
 */
export class UnsupportedExtensionError extends File2SiteError {
  constructor(public extension: string, public supportedExtensions: string[]) {
    super(
      `Unsupported file extension: ${extension}. Supported: ${supportedExtensions.join(", ")}`
    );
  }
}

/**
 * Thrown when a port is invalid
 */
export class InvalidPortError extends File2SiteError {
  constructor(public port: string | number) {
    super(`Invalid port: ${port}. Port must be a number between 1 and 65535.`);
  }
}

/**
 * Thrown when a port is already in use
 */
export class PortInUseError extends File2SiteError {
  constructor(public port: number) {
    super(`Port ${port} is already in use.`);
  }
}

/**
 * Thrown when unable to find an available port
 */
export class NoPortAvailableError extends File2SiteError {
  constructor(public portRange: { start: number; end: number }) {
    super(
      `No available port found in range ${portRange.start}-${portRange.end}.`
    );
  }
}

/**
 * Thrown when file rendering fails
 */
export class RenderError extends File2SiteError {
  constructor(public filePath: string, public originalError: Error) {
    super(`Failed to render file ${filePath}: ${originalError.message}`);
  }
}

/**
 * Thrown when export operation fails
 */
export class ExportError extends File2SiteError {
  constructor(public outputPath: string, public originalError: Error) {
    super(`Failed to export to ${outputPath}: ${originalError.message}`);
  }
}

/**
 * Thrown when path traversal is detected
 */
export class PathTraversalError extends File2SiteError {
  constructor(public attemptedPath: string) {
    super(`Path traversal detected: ${attemptedPath}`);
  }
}

/**
 * Thrown when a custom CSS file is invalid or not found
 */
export class InvalidCssFileError extends File2SiteError {
  constructor(public cssPath: string) {
    super(`Invalid or missing CSS file: ${cssPath}`);
  }
}
