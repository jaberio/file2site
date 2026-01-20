import { networkInterfaces } from "node:os";

/**
 * Get the local network IP address
 * @returns Local IP address or 'localhost' if not found
 */
export function getLocalIpAddress(): string {
  const interfaces = networkInterfaces();
  
  for (const name of Object.keys(interfaces)) {
    const networkInterface = interfaces[name];
    if (!networkInterface) continue;
    
    for (const iface of networkInterface) {
      // Skip internal (loopback) and non-IPv4 addresses
      if (iface.family === "IPv4" && !iface.internal) {
        return iface.address;
      }
    }
  }
  
  // Fallback to localhost if no network IP found
  return "localhost";
}

/**
 * Get all local network addresses (useful for displaying multiple options)
 * @returns Array of local IP addresses
 */
export function getAllLocalIpAddresses(): string[] {
  const interfaces = networkInterfaces();
  const addresses: string[] = [];
  
  for (const name of Object.keys(interfaces)) {
    const networkInterface = interfaces[name];
    if (!networkInterface) continue;
    
    for (const iface of networkInterface) {
      // Skip internal (loopback) and non-IPv4 addresses
      if (iface.family === "IPv4" && !iface.internal) {
        addresses.push(iface.address);
      }
    }
  }
  
  return addresses;
}
