import { EventEmitter } from "events";

export type DeviceStatusMode = "dev_setup_mode" | "app_running_mode";

export interface WiFiNetwork {
  ssid: string;
  rssi: number;
}

export class DeviceSimulator extends EventEmitter {
  // MAC Address (temporary, changes on each connection)
  private tempMacAddress: string = "";

  // WiFi state
  private wifiPassword: string = "";
  private wifiNetworks: WiFiNetwork[] = [];
  private wifiConnected: boolean = false;

  // Broker connected state
  private brokerConnected: boolean = false;

  // Device status mode
  private deviceStatusMode: DeviceStatusMode = "dev_setup_mode";

  constructor() {
    super();
    this.generateTempMacAddress();
    this.initializeWiFiNetworks();
  }

  // Generate a temporary MAC address (format: XX:XX:XX:XX:XX:XX)
  private generateTempMacAddress(): void {
    const bytes = Array.from({ length: 6 }, () =>
      Math.floor(Math.random() * 256)
        .toString(16)
        .padStart(2, "0")
    );
    this.tempMacAddress = bytes.join(":").toUpperCase();
  }

  // Initialize WiFi networks list
  private initializeWiFiNetworks(): void {
    this.wifiNetworks = [
      { ssid: "HomeWiFi", rssi: -45 },
      { ssid: "NeighborWiFi", rssi: -67 },
      { ssid: "GuestNetwork", rssi: -72 },
      { ssid: "OfficeWiFi", rssi: -55 },
    ];
  }

  // MAC Address
  getMacAddress(): string {
    return this.tempMacAddress;
  }

  // WiFi Networks List
  getWiFiNetworks(): WiFiNetwork[] {
    return [...this.wifiNetworks];
  }

  scanWiFiNetworks(): void {
    // Simulate network scan with slight variations
    this.wifiNetworks = [
      { ssid: "HomeWiFi", rssi: -45 + Math.floor(Math.random() * 10) },
      { ssid: "NeighborWiFi", rssi: -67 + Math.floor(Math.random() * 10) },
      { ssid: "GuestNetwork", rssi: -72 + Math.floor(Math.random() * 10) },
      { ssid: "OfficeWiFi", rssi: -55 + Math.floor(Math.random() * 10) },
    ];
    this.emit("wifiNetworksChanged", this.wifiNetworks);
  }

  // WiFi Password
  getWiFiPassword(): string {
    return this.wifiPassword;
  }

  setWiFiPassword(password: string): void {
    this.wifiPassword = password;
    this.emit("wifiPasswordChanged", this.wifiPassword);
    // Simulate connection attempt after password is set
    this.attemptWiFiConnection();
  }

  private attemptWiFiConnection(): void {
    // Simulate connection attempt
    if (this.wifiPassword === "asd123") {
      setTimeout(() => {
        this.wifiConnected = true;
        this.emit("wifiConnectionStatusChanged", this.wifiConnected);
      }, 3000);
    } else {
      setTimeout(() => {
        // Deterministic: password length > 6 = success
        const success = this.wifiPassword.length > 6;
        this.wifiConnected = success;
        this.emit("wifiConnectionStatusChanged", this.wifiConnected);
      }, 2000);
    }
  }

  // WiFi Connection Status
  getWiFiConnectionStatus(): string {
    return this.wifiConnected ? "wifi_connected" : "not_connected";
  }

  setWiFiConnectionStatus(connected: boolean): void {
    this.wifiConnected = connected;
    this.emit("wifiConnectionStatusChanged", this.wifiConnected);
  }

  // Broker Connected
  getBrokerConnected(): string {
    return this.brokerConnected ? "broker_connected" : "not_connected";
  }

  setBrokerConnected(connected: boolean): void {
    this.brokerConnected = connected;
    this.emit("brokerConnectedChanged", this.brokerConnected);
  }

  // Device Status
  getDeviceStatus(): DeviceStatusMode {
    return this.deviceStatusMode;
  }

  setDeviceStatus(mode: DeviceStatusMode): void {
    if (this.deviceStatusMode !== mode) {
      this.deviceStatusMode = mode;
      this.emit("deviceStatusChanged", this.deviceStatusMode);
    }
  }

  // Connection handler - regenerate MAC address on connection
  onConnection(): void {
    this.generateTempMacAddress();
    this.emit("macAddressChanged", this.tempMacAddress);
  }

  onDisconnection(): void {
    // Keep state as is
  }

  destroy(): void {
    // Cleanup if needed
  }
}
