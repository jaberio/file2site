import { networkInterfaces } from "node:os";

/**
 * Network interface information
 */
export type NetworkInterface = {
  /** Network interface name (e.g., 'Wi-Fi', 'Ethernet') */
  name: string;
  /** IP address */
  address: string;
  /** Whether this is likely a virtual adapter */
  isVirtual: boolean;
};

/**
 * Common virtual adapter prefixes
 */
const VIRTUAL_ADAPTER_PATTERNS = [
  /^vEthernet/i,           // Hyper-V
  /^VMware/i,              // VMware
  /^VirtualBox/i,          // VirtualBox
  /^vboxnet/i,             // VirtualBox
  /^docker/i,              // Docker
  /^br-/i,                 // Docker bridge
  /^virbr/i,               // libvirt
  /^vnet/i,                // Virtual network
  /^tap/i,                 // TAP adapter
  /^tun/i,                 // TUN adapter
  /^utun/i,                // macOS VPN
  /^awdl/i,                // Apple Wireless Direct Link
  /^llw/i,                 // macOS low-latency WLAN
  /^bridge/i,              // Bridge adapter
  /^Loopback/i,            // Loopback
];

/**
 * Check if an interface name indicates a virtual adapter
 */
function isVirtualAdapter(name: string): boolean {
  return VIRTUAL_ADAPTER_PATTERNS.some(pattern => pattern.test(name));
}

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

/**
 * Get all network interfaces with detailed information
 * @param includeVirtual - Whether to include virtual adapters (default: true)
 * @returns Array of network interface information
 */
export function getAllNetworkInterfaces(includeVirtual: boolean = true): NetworkInterface[] {
  const interfaces = networkInterfaces();
  const result: NetworkInterface[] = [];

  for (const name of Object.keys(interfaces)) {
    const networkInterface = interfaces[name];
    if (!networkInterface) continue;

    for (const iface of networkInterface) {
      // Skip internal (loopback) and non-IPv4 addresses
      if (iface.family === "IPv4" && !iface.internal) {
        const isVirtual = isVirtualAdapter(name);

        // Skip virtual adapters if not included
        if (!includeVirtual && isVirtual) {
          continue;
        }

        result.push({
          name,
          address: iface.address,
          isVirtual,
        });
      }
    }
  }

  // Sort: physical adapters first, then virtual
  return result.sort((a, b) => {
    if (a.isVirtual === b.isVirtual) return 0;
    return a.isVirtual ? 1 : -1;
  });
}
