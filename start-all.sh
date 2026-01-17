#!/bin/bash

# Start both BLE server and Streamlit dashboard
# Usage: ./start-all.sh

echo "Starting Smart Feeder Emulator..."
echo "================================"

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+"
    exit 1
fi

# Check if Python is installed
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 is not installed. Please install Python 3.10+"
    exit 1
fi

# Build TypeScript
echo "📦 Building TypeScript..."
npm run build

if [ $? -ne 0 ]; then
    echo "❌ Build failed"
    exit 1
fi

# Start BLE server in background (filtering verbose bleno logs)
echo "🚀 Starting BLE server..."
npm run start:ble &
BLE_PID=$!

# Wait for server to start
sleep 3

# Check if BLE server is running
if ! kill -0 $BLE_PID 2>/dev/null; then
    echo "❌ BLE server failed to start"
    exit 1
fi

echo "✅ BLE server started (PID: $BLE_PID)"

# Start Streamlit dashboard
echo "🚀 Starting Streamlit dashboard..."
cd python-dashboard

# Activate virtual environment if it exists
if [ -d "GATT" ]; then
    source GATT/bin/activate
fi

streamlit run dashboard.py &
STREAMLIT_PID=$!

cd ..

echo "✅ Streamlit dashboard started (PID: $STREAMLIT_PID)"
echo ""
echo "================================"
echo "✅ Both services are running!"
echo ""
echo "BLE Server: http://localhost:8765 (WebSocket)"
echo "Dashboard: http://localhost:8501"
echo ""
echo "Press Ctrl+C to stop all services"
echo "================================"

# Wait for user interrupt
trap "echo ''; echo 'Stopping services...'; kill $BLE_PID $STREAMLIT_PID 2>/dev/null; exit" INT

# Wait for processes
wait

