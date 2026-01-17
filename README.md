# Smart Feeder BLE Emulator

A complete, production-quality hybrid emulator project that makes a MacBook act as a real BLE GATT smart pet feeder and provides a Python Streamlit dashboard to control and simulate the device.

## 🚀 Quick Start (10 Minutes)

### Prerequisites

- macOS (tested on macOS 13+)
- Node.js 18+ and npm
- Python 3.10+
- Bluetooth enabled on your Mac

### Step 1: Install Dependencies

```bash
# Install Node.js dependencies
npm install

# Create Python virtual environment
cd python-dashboard
python3 -m venv GATT
source GATT/bin/activate
pip install -r requirements.txt
cd ..
```

### Step 2: Start the BLE Server

```bash
# Build and start with BLE advertising
npm run start:ble
```

You should see:

```
Smart Feeder BLE Emulator
==========================
WebSocket Port: 8765
BLE Advertising: true
Log Level: info

[BLE] State changed: poweredOn
[BLE] Advertising started
[BLE] GATT services set
[WebSocket] Server listening on ws://localhost:8765
```

### Step 3: Start the Dashboard

In a new terminal:

```bash
cd python-dashboard
source venv/bin/activate  # If not already activated
streamlit run dashboard.py
```

The dashboard will open in your browser at `http://localhost:8501`.

### Step 4: Test a Feed

1. In the dashboard, go to the **Feed Control** tab
2. Set feed amount to 10g
3. Click **Feed Now**
4. Watch the feed level decrease and logs update

### Step 5: Test BLE Connection (Optional)

1. In the dashboard, go to **BLE Control** tab
2. Ensure "BLE Advertising" is active
3. Open nRF Connect or LightBlue on your phone
4. Scan for "PetFeeder-EMU"
5. Connect and explore characteristics

**🎉 You're done!** The emulator is running and ready for testing.

## 📁 Project Structure

```
Smart Feeder/
├── src/                    # TypeScript source files
│   ├── index.ts           # Main entry point
│   ├── ble-server.ts      # BLE peripheral server
│   ├── gatt-service.ts    # GATT service and characteristics
│   ├── device-simulator.ts # Device state simulation
│   └── websocket-bridge.ts # WebSocket bridge for Python
├── dist/                   # Compiled JavaScript (generated)
├── python-dashboard/       # Streamlit dashboard
│   ├── dashboard.py       # Main dashboard UI
│   └── requirements.txt   # Python dependencies
├── tests/                  # Test files
├── docs/                   # Documentation
│   ├── architecture.md
│   ├── ble-spec.md
│   ├── setup.md
│   ├── api-docs.md
│   ├── simulation-guide.md
│   ├── extend.md
│   └── troubleshoot.md
├── package.json
├── tsconfig.json
└── README.md
```

## 🏗️ Architecture

```
┌─────────────────┐
│  Mobile App     │
│  (nRF Connect)  │
└────────┬────────┘
         │ BLE GATT
         │
┌────────▼─────────────────────────────────┐
│  Node.js BLE Server                      │
│  ┌─────────────────────────────────────┐ │
│  │  bleno (BLE Peripheral)             │ │
│  │  ┌───────────────────────────────┐  │ │
│  │  │  GATT Service &              │  │ │
│  │  │  Characteristics             │  │ │
│  │  └───────────────────────────────┘  │ │
│  └─────────────────────────────────────┘ │
│  ┌─────────────────────────────────────┐ │
│  │  Device Simulator                   │ │
│  │  (State Management)                 │ │
│  └─────────────────────────────────────┘ │
│  ┌─────────────────────────────────────┐ │
│  │  WebSocket Bridge (port 8765)       │ │
│  └─────────────────────────────────────┘ │
└────────┬──────────────────────────────────┘
         │ WebSocket
         │
┌────────▼────────┐
│  Streamlit      │
│  Dashboard      │
│  (Python)       │
└─────────────────┘
```

## 📋 Available Scripts

### Node.js

- `npm run build` - Compile TypeScript to JavaScript
- `npm start` - Build and start server (no BLE advertising)
- `npm run start:ble` - Build and start with BLE advertising
- `npm run start:dev` - Start with ts-node (development)
- `npm run lint` - Run ESLint

### Python

- `streamlit run dashboard.py` - Start the dashboard

## 📝 License

MIT License - see [LICENSE](LICENSE) file

## 🤝 Contributing

This is an emulator project.

**Note**: This emulator requires macOS for BLE functionality.
