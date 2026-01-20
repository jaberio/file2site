import { SERVER } from "../constants.js";
import { PortInUseError, NoPortAvailableError, InvalidPortError } from "../errors.js";
import { Logger } from "./logger.js";
import { createServer } from "node:net";

/**
 * Checks if a port is available
 * @param port - The port to check
 * @returns Promise that resolves to true if available, false otherwise
 */
export async function isPortAvailable(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const server = createServer();
    
    server.once("error", (err: NodeJS.ErrnoException) => {
      if (err.code === "EADDRINUSE") {
        resolve(false);
      } else {
        resolve(false);
      }
    });
    
    server.once("listening", () => {
      server.close();
      resolve(true);
    });
    
    server.listen(port);
  });
}

/**
 * Validates a port number
 * @param port - The port to validate
 * @throws InvalidPortError if port is invalid
 */
export function validatePort(port: number): void {
  if (
    !Number.isInteger(port) ||
    port < SERVER.MIN_PORT ||
    port > SERVER.MAX_PORT
  ) {
    throw new InvalidPortError(port);
  }
}

/**
 * Finds an available port within a range
 * @param preferredPort - The preferred port to try first (optional)
 * @param startPort - The start of the port range
 * @param endPort - The end of the port range
 * @returns Promise that resolves to an available port
 * @throws NoPortAvailableError if no port is available in range
 */
export async function findAvailablePort(
  preferredPort?: number,
  startPort: number = SERVER.PORT_RANGE_START,
  endPort: number = SERVER.PORT_RANGE_END
): Promise<number> {
  // Try preferred port first if specified
  if (preferredPort !== undefined) {
    try {
      validatePort(preferredPort);
      if (await isPortAvailable(preferredPort)) {
        Logger.verbose(`Using preferred port ${preferredPort}`);
        return preferredPort;
      }
      Logger.verbose(`Port ${preferredPort} is in use, searching for alternative...`);
    } catch (error) {
      if (error instanceof InvalidPortError) {
        throw error;
      }
    }
  }
  
  // Try ports in range
  const maxAttempts = Math.min(endPort - startPort + 1, SERVER.MAX_PORT_RETRIES);
  
  for (let i = 0; i < maxAttempts; i++) {
    const port = startPort + i;
    
    if (port > endPort || port > SERVER.MAX_PORT) {
      break;
    }
    
    try {
      if (await isPortAvailable(port)) {
        Logger.verbose(`Found available port ${port}`);
        return port;
      }
      Logger.verbose(`Port ${port} is in use, trying next...`);
    } catch (error) {
      Logger.debug(`Error checking port ${port}:`, error);
    }
  }
  
  throw new NoPortAvailableError({ start: startPort, end: endPort });
}
