# Quick Start Guide

Get the Smart Feeder Emulator running in under 10 minutes!

## Prerequisites Check

```bash
node --version   # Should be v18.x.x or later
python3 --version # Should be 3.10.x or later
```

## Installation (5 minutes)

### 1. Install Node.js Dependencies

```bash
cd "SmartFeeder"
npm install
npm run build
```

### 2. Set Up Python Environment

```bash
cd python-dashboard
python3 -m venv GATT
source GATT/bin/activate  # On macOS/Linux
pip install -r requirements.txt
cd ..
```

### 3. Grant Bluetooth Permission (macOS)

1. Open **System Preferences** → **Security & Privacy** → **Privacy** → **Bluetooth**
2. Add Terminal (or your terminal app) to allowed apps
3. Restart terminal if needed

## Running (2 minutes)

### Option 1: Run Both Services (Recommended)

```bash
./start-all.sh
```

This starts both the BLE server and dashboard automatically.

### Option 2: Run Separately

**Terminal 1 - BLE Server:**

```bash
npm run start:ble
```

**Terminal 2 - Dashboard:**

```bash
cd python-dashboard
source GATT/bin/activate
streamlit run dashboard.py
```

## Verification (1 minute)

1. **Check BLE Server:**

   - Should see: `[BLE] Advertising started`
   - Should see: `[WebSocket] Server listening on ws://localhost:8765`

2. **Check Dashboard:**

   - Browser opens at `http://localhost:8501`
   - Should show: "🟢 Connected"
   - Should show: "📡 BLE Advertising"

3. **Test Feed:**

   - Go to **Feed Control** tab
   - Set feed amount to 10g
   - Click **Feed Now**
   - Watch feed level decrease from 80% to 78%

## Test BLE Connection (Optional)

1. Install **nRF Connect** or **LightBlue** on your phone
2. Scan for "PetFeeder-EMU"
3. Connect to the device
4. Browse characteristics

## Next Steps

- Read [README.md](README.md) for full documentation

## Troubleshooting

If something doesn't work:

1. **BLE not advertising:**

   - Check Bluetooth is enabled
   - Check permissions (see Setup step 3)
   - Restart BLE server

2. **Dashboard not connecting:**

   - Check BLE server is running
   - Check port 8765 is not in use
   - Restart both services

3. **Build errors:**

   - Run `npm install` again
   - Check Node.js version (18+)

## Commands Reference

```bash
# Build TypeScript
npm run build

# Start BLE server (with advertising)
npm run start:ble

# Start BLE server (no advertising)
npm start

# Run tests
npm test

# Start dashboard
cd python-dashboard
source GATT/bin/activate
streamlit run dashboard.py
```

---

**That's it!** You're ready to simulate a smart pet feeder. 🐾
