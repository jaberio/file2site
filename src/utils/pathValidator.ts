import { resolve, isAbsolute, relative } from "node:path";
import { PathTraversalError } from "../errors.js";

/**
 * Validates a file path to prevent directory traversal attacks
 * @param filePath - The file path to validate
 * @param baseDir - The base directory to restrict access to (defaults to cwd)
 * @returns The normalized absolute path if valid
 * @throws PathTraversalError if path traversal is detected
 */
export function validatePath(filePath: string, baseDir?: string): string {
  const base = baseDir ? resolve(baseDir) : process.cwd();
  const normalized = resolve(filePath);
  
  // Check if the normalized path is within the base directory
  const rel = relative(base, normalized);
  
  // If relative path starts with ".." or is absolute, it's outside base
  if (rel.startsWith("..") || isAbsolute(rel)) {
    throw new PathTraversalError(filePath);
  }
  
  return normalized;
}

/**
 * Safely resolve a path relative to a base directory
 * @param basePath - The base directory
 * @param relativePath - The relative path to resolve
 * @returns The safely resolved absolute path
 * @throws PathTraversalError if path traversal is detected
 */
export function safeResolve(basePath: string, relativePath: string): string {
  const base = resolve(basePath);
  const target = resolve(base, relativePath);
  
  // Ensure the target is within the base path
  const rel = relative(base, target);
  if (rel.startsWith("..") || isAbsolute(rel)) {
    throw new PathTraversalError(relativePath);
  }
  
  return target;
}
