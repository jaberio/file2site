import chokidar from "chokidar";
import { FILE_WATCH } from "./constants.js";

/**
 * Watch configuration options
 */
export interface WatchOptions {
  /** Stability threshold in milliseconds */
  stabilityThreshold?: number;
  /** Poll interval in milliseconds */
  pollInterval?: number;
}

/**
 * Watches a file for changes and calls the callback
 * @param filePath - The file path to watch
 * @param onChange - Callback to execute on file change
 * @param options - Watch configuration options
 * @returns Chokidar watcher instance
 */
export function watchFile(
  filePath: string,
  onChange: () => void,
  options?: WatchOptions
) {
  const watcher = chokidar.watch(filePath, {
    ignoreInitial: true,
    awaitWriteFinish: {
      stabilityThreshold: options?.stabilityThreshold || FILE_WATCH.STABILITY_THRESHOLD,
      pollInterval: options?.pollInterval || FILE_WATCH.POLL_INTERVAL
    }
  });

  const trigger = () => {
    onChange();
  };

  watcher.on("change", trigger);
  watcher.on("unlink", trigger);
  watcher.on("add", trigger);

  return watcher;
}
