import bleno, { Characteristic, Descriptor, PrimaryService } from "@abandonware/bleno";
import { DeviceSimulator } from "./device-simulator";
import { DeviceService } from "./ble-uuids";

// Service and Characteristic UUIDs
const MAIN_SERVICE_UUID = DeviceService.sid;
const MAC_ADDRESS_UUID = DeviceService.cids.notifyMacAddress;
const WIFI_NETWORKS_UUID = DeviceService.cids.notifyWifiNetworks;
const WIFI_PASSWORD_UUID = DeviceService.cids.writeWifiPassword;
const WIFI_CONNECTION_STATUS_UUID = DeviceService.cids.notifyWifiConnectionStatus;
const BROKER_CONNECTED_UUID = DeviceService.cids.notifyBrokerConnected;
const DEVICE_STATUS_UUID = DeviceService.cids.notifyDeviceStatus;

export class GATTService {
  private simulator: DeviceSimulator;
  private mainService: any;
  private subscribers: Map<string, (data: Buffer) => void> = new Map();

  constructor(simulator: DeviceSimulator) {
    this.simulator = simulator;
    this.mainService = this.createMainService();
  }

  private createMainService(): any {
    return new PrimaryService({
      uuid: MAIN_SERVICE_UUID,
      characteristics: [
        this.createMacAddressCharacteristic(),
        this.createWifiNetworksCharacteristic(),
        this.createWifiPasswordCharacteristic(),
        this.createWifiConnectionStatusCharacteristic(),
        this.createBrokerConnectedCharacteristic(),
        this.createDeviceStatusCharacteristic(),
      ],
    });
  }

  getServices(): any[] {
    return [this.mainService];
  }

  // Legacy method for backward compatibility
  getService(): any {
    return this.mainService;
  }

  // MAC Address Characteristic (READ, NOTIFY) - Always emits
  private createMacAddressCharacteristic(): any {
    return new Characteristic({
      uuid: MAC_ADDRESS_UUID,
      properties: ["read", "notify"],
      descriptors: [
        new Descriptor({
          uuid: "2901",
          value: "MAC Address",
        }),
      ],
      onReadRequest: (
        offset: number,
        callback: (result: number, data?: Buffer) => void
      ) => {
        const macAddress = this.simulator.getMacAddress();
        const data = Buffer.from(macAddress, "utf8");
        callback(Characteristic.RESULT_SUCCESS, data.slice(offset));
      },
      onSubscribe: (
        maxValueSize: number,
        updateValueCallback: (data: Buffer) => void
      ) => {
        this.subscribers.set(MAC_ADDRESS_UUID, updateValueCallback);
        // Always emit on subscription
        const macAddress = this.simulator.getMacAddress();
        updateValueCallback(Buffer.from(macAddress, "utf8"));
      },
      onUnsubscribe: () => {
        this.subscribers.delete(MAC_ADDRESS_UUID);
      },
    });
  }

  // WiFi Networks Characteristic (READ, NOTIFY) - Network list with RSSI
  private createWifiNetworksCharacteristic(): any {
    return new Characteristic({
      uuid: WIFI_NETWORKS_UUID,
      properties: ["read", "notify"],
      descriptors: [
        new Descriptor({
          uuid: "2901",
          value: "WiFi Networks",
        }),
      ],
      onReadRequest: (
        offset: number,
        callback: (result: number, data?: Buffer) => void
      ) => {
        const networks = this.simulator.getWiFiNetworks();
        const json = JSON.stringify(networks);
        const data = Buffer.from(json, "utf8");
        callback(Characteristic.RESULT_SUCCESS, data.slice(offset));
      },
      onSubscribe: (
        maxValueSize: number,
        updateValueCallback: (data: Buffer) => void
      ) => {
        this.subscribers.set(WIFI_NETWORKS_UUID, updateValueCallback);
        // Send initial value
        const networks = this.simulator.getWiFiNetworks();
        const json = JSON.stringify(networks);
        updateValueCallback(Buffer.from(json, "utf8"));
      },
      onUnsubscribe: () => {
        this.subscribers.delete(WIFI_NETWORKS_UUID);
      },
    });
  }

  // WiFi Password Characteristic (WRITE)
  private createWifiPasswordCharacteristic(): any {
    return new Characteristic({
      uuid: WIFI_PASSWORD_UUID,
      properties: ["write", "writeWithoutResponse"],
      descriptors: [
        new Descriptor({
          uuid: "2901",
          value: "WiFi Password",
        }),
      ],
      onWriteRequest: (
        data: Buffer,
        offset: number,
        withoutResponse: boolean,
        callback: (result: number) => void
      ) => {
        if (data.length > 256) {
          callback(Characteristic.RESULT_INVALID_ATTRIBUTE_LENGTH);
          return;
        }

        const password = data.toString("utf8");
        this.simulator.setWiFiPassword(password);
        callback(Characteristic.RESULT_SUCCESS);
      },
    });
  }

  // WiFi Connection Status Characteristic (READ, NOTIFY) - "wifi_connected" or "not_connected"
  private createWifiConnectionStatusCharacteristic(): any {
    return new Characteristic({
      uuid: WIFI_CONNECTION_STATUS_UUID,
      properties: ["read", "notify"],
      descriptors: [
        new Descriptor({
          uuid: "2901",
          value: "WiFi Connection Status",
        }),
      ],
      onReadRequest: (
        offset: number,
        callback: (result: number, data?: Buffer) => void
      ) => {
        const status = this.simulator.getWiFiConnectionStatus();
        const data = Buffer.from(status, "utf8");
        callback(Characteristic.RESULT_SUCCESS, data.slice(offset));
      },
      onSubscribe: (
        maxValueSize: number,
        updateValueCallback: (data: Buffer) => void
      ) => {
        this.subscribers.set(WIFI_CONNECTION_STATUS_UUID, updateValueCallback);
        // Send initial value
        const status = this.simulator.getWiFiConnectionStatus();
        updateValueCallback(Buffer.from(status, "utf8"));
      },
      onUnsubscribe: () => {
        this.subscribers.delete(WIFI_CONNECTION_STATUS_UUID);
      },
    });
  }

  // Broker Connected Characteristic (READ, NOTIFY) - "broker_connected" or "not_connected"
  private createBrokerConnectedCharacteristic(): any {
    return new Characteristic({
      uuid: BROKER_CONNECTED_UUID,
      properties: ["read", "notify"],
      descriptors: [
        new Descriptor({
          uuid: "2901",
          value: "Broker Connected",
        }),
      ],
      onReadRequest: (
        offset: number,
        callback: (result: number, data?: Buffer) => void
      ) => {
        const status = this.simulator.getBrokerConnected();
        const data = Buffer.from(status, "utf8");
        callback(Characteristic.RESULT_SUCCESS, data.slice(offset));
      },
      onSubscribe: (
        maxValueSize: number,
        updateValueCallback: (data: Buffer) => void
      ) => {
        this.subscribers.set(BROKER_CONNECTED_UUID, updateValueCallback);
        // Send initial value
        const status = this.simulator.getBrokerConnected();
        updateValueCallback(Buffer.from(status, "utf8"));
      },
      onUnsubscribe: () => {
        this.subscribers.delete(BROKER_CONNECTED_UUID);
      },
    });
  }

  // Device Status Characteristic (READ, NOTIFY) - "dev_setup_mode" or "app_running_mode"
  private createDeviceStatusCharacteristic(): any {
    return new Characteristic({
      uuid: DEVICE_STATUS_UUID,
      properties: ["read", "notify"],
      descriptors: [
        new Descriptor({
          uuid: "2901",
          value: "Device Status",
        }),
      ],
      onReadRequest: (
        offset: number,
        callback: (result: number, data?: Buffer) => void
      ) => {
        const status = this.simulator.getDeviceStatus();
        const data = Buffer.from(status, "utf8");
        callback(Characteristic.RESULT_SUCCESS, data.slice(offset));
      },
      onSubscribe: (
        maxValueSize: number,
        updateValueCallback: (data: Buffer) => void
      ) => {
        this.subscribers.set(DEVICE_STATUS_UUID, updateValueCallback);
        // Send initial value
        const status = this.simulator.getDeviceStatus();
        updateValueCallback(Buffer.from(status, "utf8"));
      },
      onUnsubscribe: () => {
        this.subscribers.delete(DEVICE_STATUS_UUID);
      },
    });
  }

  // Notification helpers
  notifyMacAddress(): void {
    const callback = this.subscribers.get(MAC_ADDRESS_UUID);
    if (callback) {
      const macAddress = this.simulator.getMacAddress();
      callback(Buffer.from(macAddress, "utf8"));
    }
  }

  notifyWifiNetworks(): void {
    const callback = this.subscribers.get(WIFI_NETWORKS_UUID);
    if (callback) {
      const networks = this.simulator.getWiFiNetworks();
      const json = JSON.stringify(networks);
      callback(Buffer.from(json, "utf8"));
    }
  }

  notifyWifiConnectionStatus(): void {
    const callback = this.subscribers.get(WIFI_CONNECTION_STATUS_UUID);
    if (callback) {
      const status = this.simulator.getWiFiConnectionStatus();
      callback(Buffer.from(status, "utf8"));
    }
  }

  notifyBrokerConnected(): void {
    const callback = this.subscribers.get(BROKER_CONNECTED_UUID);
    if (callback) {
      const status = this.simulator.getBrokerConnected();
      callback(Buffer.from(status, "utf8"));
    }
  }

  notifyDeviceStatus(): void {
    const callback = this.subscribers.get(DEVICE_STATUS_UUID);
    if (callback) {
      const status = this.simulator.getDeviceStatus();
      callback(Buffer.from(status, "utf8"));
    }
  }
}
