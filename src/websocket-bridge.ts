import { WebSocketServer, WebSocket } from "ws";
import { DeviceSimulator } from "./device-simulator";
import { BLEServer } from "./ble-server";

export interface BridgeMessage {
  id?: string | number;
  method: string;
  params?: any;
}

export interface BridgeResponse {
  id?: string | number;
  result?: any;
  error?: {
    code: number;
    message: string;
    data?: any;
  };
}

export class WebSocketBridge {
  private wss: WebSocketServer;
  private simulator: DeviceSimulator;
  private bleServer: BLEServer | null = null;
  private clients: Set<WebSocket> = new Set();
  private logBuffer: string[] = [];
  private maxLogBufferSize = 1000;

  constructor(port: number, simulator: DeviceSimulator) {
    this.simulator = simulator;
    this.wss = new WebSocketServer({ port });

    this.setupWebSocket();
    this.setupSimulatorListeners();

    console.log(`[WebSocket] Server listening on ws://localhost:${port}`);
  }

  setBLEServer(bleServer: BLEServer): void {
    this.bleServer = bleServer;
    // Listen for advertising status changes
    bleServer.on("advertisingStatusChanged", (isAdvertising: boolean) => {
      this.broadcast({
        method: "bleAdvertisingStatusUpdate",
        params: { bleAdvertising: isAdvertising },
      });
      this.addLog(`BLE advertising ${isAdvertising ? "started" : "stopped"}`);
    });
  }

  private setupWebSocket(): void {
    this.wss.on("connection", (ws: WebSocket) => {
      this.clients.add(ws);

      // Send initial state
      this.sendToClient(ws, {
        method: "stateUpdate",
        params: {
          macAddress: this.simulator.getMacAddress(),
          wifiNetworks: this.simulator.getWiFiNetworks(),
          wifiPassword: this.simulator.getWiFiPassword(),
          wifiConnectionStatus: this.simulator.getWiFiConnectionStatus(),
          brokerConnected: this.simulator.getBrokerConnected(),
          deviceStatus: this.simulator.getDeviceStatus(),
          bleAdvertising: this.bleServer?.isAdvertising() || false,
        },
      });

      // Send recent logs
      if (this.logBuffer.length > 0) {
        this.sendToClient(ws, {
          method: "logs",
          params: {
            logs: this.logBuffer.slice(-100), // Last 100 logs
          },
        });
      }

      ws.on("message", (data: Buffer) => {
        try {
          const message: BridgeMessage = JSON.parse(data.toString());
          this.handleMessage(ws, message);
        } catch (error) {
          this.sendError(ws, null, -32700, "Parse error", error);
        }
      });

      ws.on("close", () => {
        this.clients.delete(ws);
      });

      ws.on("error", (error: Error) => {
        console.error("[WebSocket] Error:", error);
        this.clients.delete(ws);
      });
    });
  }

  private setupSimulatorListeners(): void {
    this.simulator.on("macAddressChanged", (macAddress) => {
      this.broadcast({
        method: "macAddressUpdate",
        params: { macAddress },
      });
      this.addLog(`MAC address changed: ${macAddress}`);
    });

    this.simulator.on("wifiNetworksChanged", (networks) => {
      this.broadcast({
        method: "wifiNetworksUpdate",
        params: { wifiNetworks: networks },
      });
      this.addLog(`WiFi networks updated`);
    });

    this.simulator.on("wifiPasswordChanged", (password) => {
      this.broadcast({
        method: "wifiPasswordUpdate",
        params: { wifiPassword: password },
      });
      this.addLog(`WiFi password updated`);
    });

    this.simulator.on("wifiConnectionStatusChanged", (connected) => {
      const status = this.simulator.getWiFiConnectionStatus();
      this.broadcast({
        method: "wifiConnectionStatusUpdate",
        params: { wifiConnectionStatus: status },
      });
      this.addLog(`WiFi connection status: ${status}`);
    });

    this.simulator.on("brokerConnectedChanged", (connected) => {
      const status = this.simulator.getBrokerConnected();
      this.broadcast({
        method: "brokerConnectedUpdate",
        params: { brokerConnected: status },
      });
      this.addLog(`Broker connected: ${status}`);
    });

    this.simulator.on("deviceStatusChanged", (status) => {
      this.broadcast({
        method: "deviceStatusUpdate",
        params: { deviceStatus: status },
      });
      this.addLog(`Device status: ${status}`);
    });
  }

  private handleMessage(ws: WebSocket, message: BridgeMessage): void {
    const { id, method, params } = message;

    switch (method) {
      case "readCharacteristic":
        this.handleReadCharacteristic(ws, id, params);
        break;
      case "writeCharacteristic":
        this.handleWriteCharacteristic(ws, id, params);
        break;
      case "startAdvertising":
        this.handleStartAdvertising(ws, id);
        break;
      case "stopAdvertising":
        this.handleStopAdvertising(ws, id);
        break;
      case "setWiFiPassword":
        this.handleSetWiFiPassword(ws, id, params);
        break;
      case "scanWiFiNetworks":
        this.handleScanWiFiNetworks(ws, id);
        break;
      case "setWifiConnectionStatus":
        this.handleSetWifiConnectionStatus(ws, id, params);
        break;
      case "setBrokerConnected":
        this.handleSetBrokerConnected(ws, id, params);
        break;
      case "setDeviceStatus":
        this.handleSetDeviceStatus(ws, id, params);
        break;
      case "emitWifiNetworks":
        this.handleEmitWifiNetworks(ws, id);
        break;
      case "emitWifiConnectionStatus":
        this.handleEmitWifiConnectionStatus(ws, id);
        break;
      case "emitBrokerConnected":
        this.handleEmitBrokerConnected(ws, id);
        break;
      default:
        this.sendError(ws, id, -32601, "Method not found", { method });
    }
  }

  // Handler methods
  private handleReadCharacteristic(ws: WebSocket, id: any, params: any): void {
    const { uuid } = params;
    let result: any;

    switch (uuid) {
      case "a1b2c3d4-e5f6-7890-abcd-ef1234567890": // MAC Address
        result = this.simulator.getMacAddress();
        break;
      case "b2c3d4e5-f6a7-8901-bcde-f12345678901": // WiFi Networks
        result = this.simulator.getWiFiNetworks();
        break;
      case "d4e5f6a7-b8c9-0123-def1-234567890123": // WiFi Connection Status
        result = this.simulator.getWiFiConnectionStatus();
        break;
      case "e5f6a7b8-c9d0-1234-ef12-345678901234": // Broker Connected
        result = this.simulator.getBrokerConnected();
        break;
      case "f6a7b8c9-d0e1-2345-f123-456789012345": // Device Status
        result = this.simulator.getDeviceStatus();
        break;
      default:
        this.sendError(ws, id, -32602, "Invalid characteristic UUID", { uuid });
        return;
    }

    this.sendResponse(ws, id, result);
  }

  private handleWriteCharacteristic(ws: WebSocket, id: any, params: any): void {
    const { uuid, value } = params;

    switch (uuid) {
      case "c3d4e5f6-a7b8-9012-cdef-123456789012": // WiFi Password
        this.simulator.setWiFiPassword(value);
        this.sendResponse(ws, id, { success: true });
        break;
      default:
        this.sendError(ws, id, -32602, "Invalid characteristic UUID or write not supported", { uuid });
    }
  }

  private handleStartAdvertising(ws: WebSocket, id: any): void {
    if (!this.bleServer) {
      this.sendError(ws, id, -32603, "BLE server not available", {});
      return;
    }

    this.bleServer.startAdvertising();
    this.sendResponse(ws, id, { advertising: this.bleServer.isAdvertising() });
    this.addLog("BLE advertising start requested");
  }

  private handleStopAdvertising(ws: WebSocket, id: any): void {
    if (!this.bleServer) {
      this.sendError(ws, id, -32603, "BLE server not available", {});
      return;
    }

    this.bleServer.stopAdvertising();
    this.sendResponse(ws, id, { advertising: false });
    this.addLog("BLE advertising stop requested");
  }

  private handleSetWiFiPassword(ws: WebSocket, id: any, params: any): void {
    const { password } = params;
    this.simulator.setWiFiPassword(password);
    this.sendResponse(ws, id, { success: true });
    this.addLog(`WiFi password set`);
  }

  private handleScanWiFiNetworks(ws: WebSocket, id: any): void {
    this.simulator.scanWiFiNetworks();
    this.sendResponse(ws, id, { success: true });
    this.addLog(`WiFi networks scan initiated`);
  }

  private handleSetWifiConnectionStatus(ws: WebSocket, id: any, params: any): void {
    const { connected } = params;
    this.simulator.setWiFiConnectionStatus(connected);
    this.sendResponse(ws, id, { success: true });
    this.addLog(`WiFi connection status set to: ${connected}`);
  }

  private handleSetBrokerConnected(ws: WebSocket, id: any, params: any): void {
    const { connected } = params;
    this.simulator.setBrokerConnected(connected);
    this.sendResponse(ws, id, { success: true });
    this.addLog(`Broker connected set to: ${connected}`);
  }

  private handleSetDeviceStatus(ws: WebSocket, id: any, params: any): void {
    const { mode } = params;
    if (mode !== "dev_setup_mode" && mode !== "app_running_mode") {
      this.sendError(ws, id, -32602, "Invalid device status mode", { mode });
      return;
    }
    this.simulator.setDeviceStatus(mode);
    this.sendResponse(ws, id, { success: true });
    this.addLog(`Device status set to: ${mode}`);
  }

  private handleEmitWifiNetworks(ws: WebSocket, id: any): void {
    if (!this.bleServer) {
      this.sendError(ws, id, -32603, "BLE server not available", {});
      return;
    }
    this.bleServer.notifyWifiNetworks();
    this.sendResponse(ws, id, { success: true });
    this.addLog("WiFi Networks notification emitted manually");
  }

  private handleEmitWifiConnectionStatus(ws: WebSocket, id: any): void {
    if (!this.bleServer) {
      this.sendError(ws, id, -32603, "BLE server not available", {});
      return;
    }
    this.bleServer.notifyWifiConnectionStatus();
    this.sendResponse(ws, id, { success: true });
    this.addLog("WiFi Connection Status notification emitted manually");
  }

  private handleEmitBrokerConnected(ws: WebSocket, id: any): void {
    if (!this.bleServer) {
      this.sendError(ws, id, -32603, "BLE server not available", {});
      return;
    }
    this.bleServer.notifyBrokerConnected();
    this.sendResponse(ws, id, { success: true });
    this.addLog("Broker Connected notification emitted manually");
  }

  // Helper methods
  private sendResponse(ws: WebSocket, id: any, result: any): void {
    const response: BridgeResponse = { id, result };
    ws.send(JSON.stringify(response));
  }

  private sendError(
    ws: WebSocket,
    id: any,
    code: number,
    message: string,
    data?: any
  ): void {
    const response: BridgeResponse = {
      id,
      error: { code, message, data },
    };
    ws.send(JSON.stringify(response));
  }

  private sendToClient(ws: WebSocket, message: any): void {
    ws.send(JSON.stringify(message));
  }

  private broadcast(message: any): void {
    const data = JSON.stringify(message);
    this.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(data);
      }
    });
  }

  private addLog(message: string): void {
    const timestamp = new Date().toISOString();
    const logEntry = `[${timestamp}] ${message}`;
    this.logBuffer.push(logEntry);

    if (this.logBuffer.length > this.maxLogBufferSize) {
      this.logBuffer.shift();
    }

    // Broadcast log to clients
    this.broadcast({
      method: "log",
      params: { message: logEntry },
    });

    console.log(logEntry);
  }

  close(): void {
    this.wss.close();
    this.simulator.destroy();
  }
}
