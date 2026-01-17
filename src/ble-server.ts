import bleno from "@abandonware/bleno";
import { EventEmitter } from "events";
import { DeviceSimulator } from "./device-simulator";
import { GATTService } from "./gatt-service";

export class BLEServer extends EventEmitter {
  private simulator: DeviceSimulator;
  private service: GATTService;
  private advertising: boolean = false;

  constructor(simulator: DeviceSimulator) {
    super();
    this.simulator = simulator;
    this.service = new GATTService(simulator);

    this.setupBleno();
    this.setupSimulatorListeners();
  }

  private setupBleno(): void {
    const serviceUuid = "7f8e9d0c-1b2a-3456-7890-abcdef123456"; // Main Service
    console.log(`[BLE] Initializing BLE server`);
    console.log(`[BLE] Main Service UUID: ${serviceUuid}`);

    bleno.on("stateChange", (state: string) => {
      if (state === "poweredOn") {
        console.log("[BLE] BLE powered on");
        if (this.advertising) {
          this.startAdvertising();
        }
      } else if (state !== "poweredOn") {
        console.error(`[BLE] BLE state changed to: ${state}`);
        bleno.stopAdvertising();
        this.advertising = false;
        this.emit("advertisingStatusChanged", false);
      }
    });

    bleno.on("advertisingStart", (error: Error | null | undefined) => {
      const serviceUuid = "7f8e9d0c-1b2a-3456-7890-abcdef123456";

      if (error) {
        console.error(`[BLE] Advertising failed: ${error.message}`);
        this.advertising = false;
        this.emit("advertisingStatusChanged", false);
      } else {
        console.log("[BLE] ✓ Advertising started");
        console.log(`[BLE] Device name: PetFeeder-EMU`);
        console.log(`[BLE] Main Service UUID: ${serviceUuid}`);

        if (process.platform === "darwin") {
          console.log(
            `[BLE] Note: Device may appear with macOS system name (identify by UUID)`
          );
        }

        this.advertising = true;
        this.emit("advertisingStatusChanged", true);
        bleno.setServices(
          this.service.getServices(),
          (error: Error | null | undefined) => {
            if (error) {
              console.error(
                `[BLE] Failed to set GATT services: ${error.message}`
              );
            } else {
              console.log("[BLE] ✓ GATT services ready");
            }
          }
        );
      }
    });

    bleno.on("advertisingStop", () => {
      console.log("[BLE] Advertising stopped");
      this.advertising = false;
      this.emit("advertisingStatusChanged", false);
    });

    bleno.on("accept", (clientAddress: string) => {
      console.log(`[BLE] Client connected: ${clientAddress}`);
      this.simulator.onConnection();
    });

    bleno.on("disconnect", (clientAddress: string) => {
      console.log(`[BLE] Client disconnected: ${clientAddress}`);
      this.simulator.onDisconnection();
    });
  }

  private setupSimulatorListeners(): void {
    this.simulator.on("macAddressChanged", () => {
      this.service.notifyMacAddress();
    });

    this.simulator.on("wifiNetworksChanged", () => {
      this.service.notifyWifiNetworks();
    });

    this.simulator.on("wifiConnectionStatusChanged", () => {
      this.service.notifyWifiConnectionStatus();
    });

    this.simulator.on("brokerConnectedChanged", () => {
      this.service.notifyBrokerConnected();
    });

    this.simulator.on("deviceStatusChanged", () => {
      this.service.notifyDeviceStatus();
    });
  }

  startAdvertising(): void {
    const serviceUuid = "7f8e9d0c-1b2a-3456-7890-abcdef123456";

    if (!bleno.state || bleno.state !== "poweredOn") {
      console.log(
        `[BLE] Waiting for BLE to power on (current: ${bleno.state})`
      );
      this.advertising = true;
      return;
    }

    bleno.startAdvertising(
      "PetFeeder-EMU",
      [serviceUuid],
      (error: Error | null | undefined) => {
        if (error) {
          console.error(`[BLE] Failed to start advertising: ${error.message}`);
          console.error(
            `[BLE] Check Bluetooth permissions and ensure Bluetooth is enabled`
          );
          this.advertising = false;
          this.emit("advertisingStatusChanged", false);
        }
        // Note: advertising status will be set in advertisingStart event
      }
    );
  }

  stopAdvertising(): void {
    bleno.stopAdvertising();
    this.advertising = false;
    this.emit("advertisingStatusChanged", false);
  }

  isAdvertising(): boolean {
    return this.advertising;
  }

  // Manual notification methods for dashboard
  notifyWifiNetworks(): void {
    this.service.notifyWifiNetworks();
  }

  notifyWifiConnectionStatus(): void {
    this.service.notifyWifiConnectionStatus();
  }

  notifyBrokerConnected(): void {
    this.service.notifyBrokerConnected();
  }

  getConnectedClients(): string[] {
    // bleno doesn't expose connected clients directly
    return [];
  }
}
