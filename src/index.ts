#!/usr/bin/env node

import { BLEServer } from "./ble-server";
import { WebSocketBridge } from "./websocket-bridge";
import { DeviceSimulator } from "./device-simulator";

const args = process.argv.slice(2);
const shouldAdvertise = args.includes("--advertise");
const noBLE = args.includes("--no-ble");
const port = parseInt(
  args.find((arg) => arg.startsWith("--port="))?.split("=")[1] || "8765",
  10
);
const logLevel =
  args.find((arg) => arg.startsWith("--log-level="))?.split("=")[1] || "info";

console.log("Smart Feeder BLE Emulator");
console.log("==========================");
console.log(`WebSocket: ws://localhost:${port}`);
if (!noBLE) {
  console.log(`BLE: ${shouldAdvertise ? "Enabled" : "Disabled"}`);
  if (shouldAdvertise) {
    console.log(`Main Service UUID: 7f8e9d0c-1b2a-3456-7890-abcdef123456`);
    console.log(`  - MAC Address: a1b2c3d4-e5f6-7890-abcd-ef1234567890`);
    console.log(`  - WiFi Networks: b2c3d4e5-f6a7-8901-bcde-f12345678901`);
    console.log(`  - WiFi Password: c3d4e5f6-a7b8-9012-cdef-123456789012`);
    console.log(`  - WiFi Connection Status: d4e5f6a7-b8c9-0123-def1-234567890123`);
    console.log(`  - Broker Connected: e5f6a7b8-c9d0-1234-ef12-345678901234`);
    console.log(`  - Device Status: f6a7b8c9-d0e1-2345-f123-456789012345`);
  }
}
console.log("");

const simulator = new DeviceSimulator();
const wsBridge = new WebSocketBridge(port, simulator);

if (!noBLE) {
  const bleServer = new BLEServer(simulator);
  wsBridge.setBLEServer(bleServer);

  if (shouldAdvertise) {
    setTimeout(() => {
      bleServer.startAdvertising();
    }, 2000);
  }
} else {
  console.log("BLE disabled (--no-ble flag)");
}

// Graceful shutdown
process.on("SIGINT", () => {
  console.log("\nShutting down...");
  wsBridge.close();
  if (!noBLE) {
    process.exit(0);
  }
});
