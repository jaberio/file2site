import { LogLevel } from "../constants.js";

/**
 * Logger utility with verbosity levels
 */
export class Logger {
  private static level: LogLevel = LogLevel.INFO;

  /**
   * Set the global logging level
   */
  static setLevel(level: LogLevel): void {
    Logger.level = level;
  }

  /**
   * Get the current logging level
   */
  static getLevel(): LogLevel {
    return Logger.level;
  }

  /**
   * Log an error message
   */
  static error(message: string, ...args: unknown[]): void {
    if (Logger.level >= LogLevel.ERROR) {
      console.error(`[ERROR] ${message}`, ...args);
    }
  }

  /**
   * Log a warning message
   */
  static warn(message: string, ...args: unknown[]): void {
    if (Logger.level >= LogLevel.WARN) {
      console.warn(`[WARN] ${message}`, ...args);
    }
  }

  /**
   * Log an info message
   */
  static info(message: string, ...args: unknown[]): void {
    if (Logger.level >= LogLevel.INFO) {
      console.log(message, ...args);
    }
  }

  /**
   * Log a verbose message
   */
  static verbose(message: string, ...args: unknown[]): void {
    if (Logger.level >= LogLevel.VERBOSE) {
      console.log(`[VERBOSE] ${message}`, ...args);
    }
  }

  /**
   * Log a debug message
   */
  static debug(message: string, ...args: unknown[]): void {
    if (Logger.level >= LogLevel.DEBUG) {
      console.log(`[DEBUG] ${message}`, ...args);
    }
  }

  /**
   * Log a success message (always shown)
   */
  static success(message: string, ...args: unknown[]): void {
    console.log(`✓ ${message}`, ...args);
  }
}
