/**
 * `DeviceService` is a BLE service for device management and status.
 * It has a unique `sid` and six characteristics: `notifyMacAddress`, `notifyWifiNetworks`, `writeWifiPassword`, `notifyWifiConnectionStatus`, `notifyBrokerConnected`, and `notifyDeviceStatus`.
 *
 * Characteristics:
 * - `notifyMacAddress`: Notifies the app of the device's temporary MAC address. The MAC address is regenerated on each BLE connection and always emits on subscription.
 * - `notifyWifiNetworks`: Notifies the app of available WiFi networks list along with RSSI values.
 * - `writeWifiPassword`: Allows the app to write WiFi password to the device.
 * - `notifyWifiConnectionStatus`: Notifies the app of WiFi connection status. Values: "wifi_connected" or "not_connected".
 * - `notifyBrokerConnected`: Notifies the app of the broker connection status. Values: "broker_connected" or "not_connected".
 * - `notifyDeviceStatus`: Notifies the app of the device's current mode status. Two modes are supported: "dev_setup_mode" or "app_running_mode".
 *
 * @type {{sid: string, cids: {notifyMacAddress: string, notifyWifiNetworks: string, writeWifiPassword: string, notifyWifiConnectionStatus: string, notifyBrokerConnected: string, notifyDeviceStatus: string}}}
 */
export const DeviceService: {
  sid: string;
  cids: {
    notifyMacAddress: string;
    notifyWifiNetworks: string;
    writeWifiPassword: string;
    notifyWifiConnectionStatus: string;
    notifyBrokerConnected: string;
    notifyDeviceStatus: string;
  };
} = {
  sid: "7f8e9d0c-1b2a-3456-7890-abcdef123456",
  cids: {
    notifyMacAddress: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    notifyWifiNetworks: "b2c3d4e5-f6a7-8901-bcde-f12345678901",
    writeWifiPassword: "c3d4e5f6-a7b8-9012-cdef-123456789012",
    notifyWifiConnectionStatus: "d4e5f6a7-b8c9-0123-def1-234567890123",
    notifyBrokerConnected: "e5f6a7b8-c9d0-1234-ef12-345678901234",
    notifyDeviceStatus: "f6a7b8c9-d0e1-2345-f123-456789012345",
  },
};
