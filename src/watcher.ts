import chokidar from "chokidar";

export function watchFile(filePath: string, onChange: () => void) {
  const watcher = chokidar.watch(filePath, {
    ignoreInitial: true,
    awaitWriteFinish: {
      stabilityThreshold: 80,
      pollInterval: 10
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
