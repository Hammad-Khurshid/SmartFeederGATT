import streamlit as st
import json
import websocket
import threading
import queue
import time
from datetime import datetime
from typing import Optional, Dict, Any

# WebSocket connection management
class WebSocketClient:
    def __init__(self, url: str = 'ws://localhost:8765'):
        self.url = url
        self.ws: Optional[websocket.WebSocketApp] = None
        self.message_queue = queue.Queue()
        self.connected = False
        self.reconnect_attempts = 0
        self.max_reconnect_attempts = 5
        
    def connect(self):
        if self.connected:
            return True
        try:
            self.ws = websocket.WebSocketApp(
                self.url,
                on_open=self.on_open,
                on_message=self.on_message,
                on_error=self.on_error,
                on_close=self.on_close
            )
            thread = threading.Thread(target=self.ws.run_forever)
            thread.daemon = True
            thread.start()
            time.sleep(0.3)
            return True
        except Exception as e:
            print(f'[WebSocket] Connection error: {e}')
            return False
    
    def on_open(self, ws):
        self.connected = True
        self.reconnect_attempts = 0
    
    def on_message(self, ws, message):
        try:
            data = json.loads(message)
            self.message_queue.put(data)
        except Exception as e:
            st.error(f'Message parse error: {e}')
    
    def on_error(self, ws, error):
        print(f'[WebSocket] Error: {error}')
    
    def on_close(self, ws, close_status_code, close_msg):
        self.connected = False
        if self.reconnect_attempts < self.max_reconnect_attempts:
            time.sleep(2)
            self.reconnect_attempts += 1
            self.connect()
    
    def send(self, method: str, params: Optional[Dict] = None, request_id: int = 1):
        if not self.connected or not self.ws:
            st.warning('Not connected to WebSocket')
            return None
        
        message = {
            'id': request_id,
            'method': method,
            'params': params or {}
        }
        
        try:
            self.ws.send(json.dumps(message))
            return request_id
        except Exception as e:
            st.error(f'Send error: {e}')
            return None
    
    def get_messages(self):
        messages = []
        while not self.message_queue.empty():
            try:
                messages.append(self.message_queue.get_nowait())
            except queue.Empty:
                break
        return messages
    
    def disconnect(self):
        if self.ws:
            self.ws.close()
        self.connected = False

# Initialize session state
if 'ws_client' not in st.session_state:
    st.session_state.ws_client = WebSocketClient()
    st.session_state.mac_address = 'AA:BB:CC:DD:EE:FF'
    st.session_state.wifi_networks = []
    st.session_state.wifi_password = ''
    st.session_state.wifi_connection_status = 'not_connected'
    st.session_state.broker_connected = 'not_connected'
    st.session_state.device_status = 'dev_setup_mode'
    st.session_state.ble_advertising = False
    st.session_state.logs = []
    st.session_state.request_counter = 1
    st.session_state.ws_client.connect()

# Process WebSocket messages
def process_messages():
    if st.session_state.ws_client.connected:
        messages = st.session_state.ws_client.get_messages()
        for msg in messages:
            if msg.get('method') == 'stateUpdate':
                params = msg.get('params', {})
                st.session_state.mac_address = params.get('macAddress', st.session_state.mac_address)
                st.session_state.wifi_networks = params.get('wifiNetworks', st.session_state.wifi_networks)
                st.session_state.wifi_password = params.get('wifiPassword', st.session_state.wifi_password)
                st.session_state.wifi_connection_status = params.get('wifiConnectionStatus', st.session_state.wifi_connection_status)
                st.session_state.broker_connected = params.get('brokerConnected', st.session_state.broker_connected)
                st.session_state.device_status = params.get('deviceStatus', st.session_state.device_status)
                st.session_state.ble_advertising = params.get('bleAdvertising', False)
            elif msg.get('method') == 'macAddressUpdate':
                st.session_state.mac_address = msg.get('params', {}).get('macAddress', st.session_state.mac_address)
            elif msg.get('method') == 'wifiNetworksUpdate':
                st.session_state.wifi_networks = msg.get('params', {}).get('wifiNetworks', st.session_state.wifi_networks)
            elif msg.get('method') == 'wifiPasswordUpdate':
                st.session_state.wifi_password = msg.get('params', {}).get('wifiPassword', st.session_state.wifi_password)
            elif msg.get('method') == 'wifiConnectionStatusUpdate':
                st.session_state.wifi_connection_status = msg.get('params', {}).get('wifiConnectionStatus', st.session_state.wifi_connection_status)
            elif msg.get('method') == 'brokerConnectedUpdate':
                st.session_state.broker_connected = msg.get('params', {}).get('brokerConnected', st.session_state.broker_connected)
            elif msg.get('method') == 'deviceStatusUpdate':
                st.session_state.device_status = msg.get('params', {}).get('deviceStatus', st.session_state.device_status)
            elif msg.get('method') == 'bleAdvertisingStatusUpdate':
                st.session_state.ble_advertising = msg.get('params', {}).get('bleAdvertising', False)
            elif msg.get('method') == 'log' or msg.get('method') == 'logs':
                log_entry = msg.get('params', {}).get('message') or msg.get('params', {}).get('logs', [])
                if isinstance(log_entry, str):
                    st.session_state.logs.append(log_entry)
                elif isinstance(log_entry, list):
                    st.session_state.logs.extend(log_entry)
                if len(st.session_state.logs) > 500:
                    st.session_state.logs = st.session_state.logs[-500:]

# UI Layout
st.set_page_config(page_title='Smart Feeder Emulator Dashboard', layout='wide')

# Process messages on each rerun
process_messages()

st.title('🐾 Smart Feeder Emulator Dashboard')

st.markdown('---')

# Connection status
col1, col2, col3 = st.columns(3)
with col1:
    if st.session_state.ws_client.connected:
        st.success('🟢 Connected')
    else:
        st.error('🔴 Disconnected')
        if st.button('Connect', key='connect_btn'):
            st.session_state.ws_client.connect()
            time.sleep(0.5)
            st.rerun()

with col2:
    if st.session_state.ble_advertising:
        st.success('📡 BLE Advertising')
    else:
        st.info('📡 BLE Not Advertising')

with col3:
    status_display = st.session_state.device_status.replace('_', ' ').title()
    st.metric('Device Status', status_display)

st.markdown('---')

# Main dashboard cards
col1, col2, col3, col4 = st.columns(4)

with col1:
    st.subheader('MAC Address')
    st.text(st.session_state.mac_address)
    st.caption('Temporary MAC (changes on connection)')

with col2:
    st.subheader('WiFi Status')
    if st.session_state.wifi_connection_status == 'wifi_connected':
        st.success('✓ Connected')
    else:
        st.warning('✗ Not Connected')
    st.caption(f"Password: {'Set' if st.session_state.wifi_password else 'Not Set'}")

with col3:
    st.subheader('Broker Connected')
    if st.session_state.broker_connected == 'broker_connected':
        st.success('✓ Connected')
    else:
        st.warning('✗ Disconnected')

with col4:
    st.subheader('Device Status')
    if st.session_state.device_status == 'dev_setup_mode':
        st.info('Setup Mode')
    else:
        st.success('App Running')

st.markdown('---')

# Tabs
tab1, tab2, tab3, tab4 = st.tabs(['BLE Control', 'WiFi', 'Broker', 'Logs'])

# Tab 1: BLE Control
with tab1:
    st.header('BLE Advertising Control')
    
    col1, col2 = st.columns(2)
    
    with col1:
        if st.button('Start Advertising', type='primary', use_container_width=True, key='start_advertising_btn'):
            st.session_state.ws_client.send('startAdvertising')
            st.success('Advertising started')
            time.sleep(0.5)
            st.rerun()
    
    with col2:
        if st.button('Stop Advertising', use_container_width=True, key='stop_advertising_btn'):
            st.session_state.ws_client.send('stopAdvertising')
            st.info('Advertising stopped')
            time.sleep(0.5)
            st.rerun()
    
    st.markdown('---')
    st.subheader('Device Information')
    st.json({
        'mac_address': st.session_state.mac_address,
        'wifi_networks': st.session_state.wifi_networks,
        'wifi_password': '***' if st.session_state.wifi_password else '',
        'wifi_connection_status': st.session_state.wifi_connection_status,
        'broker_connected': st.session_state.broker_connected,
        'device_status': st.session_state.device_status
    })
    
    st.markdown('---')
    st.subheader('Device Status Control')
    status_mode = st.selectbox(
        'Device Status Mode',
        ['dev_setup_mode', 'app_running_mode'],
        index=0 if st.session_state.device_status == 'dev_setup_mode' else 1,
        key='device_status_select'
    )
    if st.button('Set Device Status', use_container_width=True, key='set_device_status_btn'):
        st.session_state.request_counter += 1
        st.session_state.ws_client.send('setDeviceStatus', {'mode': status_mode}, st.session_state.request_counter)
        st.success(f'Device status set to: {status_mode}')
        st.rerun()
    
    st.markdown('---')
    st.subheader('BLE Testing Instructions')
    st.markdown(f'''
    **Step-by-Step Guide:**
    
    1. **Turn on your Mac's Bluetooth** (if not already on)
    
    2. **Start BLE advertising** using the button above
    
    3. **Open nRF Connect** (or LightBlue) on your mobile device
    
    4. **Scan for BLE devices** - Look for your Mac's name (may appear as your macOS system name)
       - **Tip:** Filter by Service UUID: `7f8e9d0c-1b2a-3456-7890-abcdef123456`
    
    5. **Connect to your Mac** - Tap on your Mac's device name in the scan results
    
    6. **Scroll down** to find the **Device Service** UUID: **`7f8e9d0c-1b2a-3456-7890-abcdef123456`**
    
    7. **Click on the service UUID** to expand it
    
    8. **You will see 6 characteristics:**
       - **MAC Address:** `a1b2c3d4-e5f6-7890-abcd-ef1234567890` (READ, NOTIFY)
       - **WiFi Networks:** `b2c3d4e5-f6a7-8901-bcde-f12345678901` (READ, NOTIFY)
       - **WiFi Password:** `c3d4e5f6-a7b8-9012-cdef-123456789012` (WRITE)
       - **WiFi Connection Status:** `d4e5f6a7-b8c9-0123-def1-234567890123` (READ, NOTIFY)
       - **Broker Connected:** `e5f6a7b8-c9d0-1234-ef12-345678901234` (READ, NOTIFY)
       - **Device Status:** `f6a7b8c9-d0e1-2345-f123-456789012345` (READ, NOTIFY)
    
    9. **Test read/write operations** on the characteristics
    
    10. **Subscribe to notifications** to receive updates
    ''')

# Tab 2: WiFi
with tab2:
    st.header('WiFi Configuration')
    
    # WiFi Networks Section
    st.subheader('WiFi Networks')
    if st.session_state.wifi_networks:
        networks_df = st.session_state.wifi_networks
        if isinstance(networks_df, list) and len(networks_df) > 0:
            st.json(networks_df)
        else:
            st.info('No networks available')
    else:
        st.info('No networks scanned yet')
    
    col1, col2 = st.columns(2)
    with col1:
        if st.button('Scan WiFi Networks', type='primary', use_container_width=True, key='scan_wifi_btn'):
            st.session_state.request_counter += 1
            st.session_state.ws_client.send('scanWiFiNetworks', {}, st.session_state.request_counter)
            st.success('WiFi scan initiated')
            st.rerun()
    
    with col2:
        if st.button('Emit WiFi Networks', use_container_width=True, key='emit_wifi_networks_btn'):
            st.session_state.request_counter += 1
            st.session_state.ws_client.send('emitWifiNetworks', {}, st.session_state.request_counter)
            st.info('WiFi Networks notification emitted')
            st.rerun()
    
    st.markdown('---')
    
    # WiFi Password Section
    st.subheader('WiFi Password')
    wifi_password_input = st.text_input('WiFi Password', value=st.session_state.wifi_password, max_chars=256, type='password', key='wifi_password_input')
    
    if st.button('Set WiFi Password', type='primary', use_container_width=True, key='set_wifi_password_btn'):
        if wifi_password_input:
            st.session_state.request_counter += 1
            st.session_state.ws_client.send('setWiFiPassword', {'password': wifi_password_input}, st.session_state.request_counter)
            st.success('WiFi password set')
            st.rerun()
        else:
            st.warning('Please enter a WiFi password')
    
    st.markdown('---')
    
    # WiFi Connection Status Section
    st.subheader('WiFi Connection Status')
    current_status = st.session_state.wifi_connection_status
    if current_status == 'wifi_connected':
        st.success('✓ WiFi Connected')
    else:
        st.warning('✗ WiFi Not Connected')
    
    wifi_connected_toggle = st.checkbox('WiFi Connected', value=(current_status == 'wifi_connected'), key='wifi_connected_toggle')
    
    col3, col4 = st.columns(2)
    with col3:
        if st.button('Set WiFi Connection Status', type='primary', use_container_width=True, key='set_wifi_status_btn'):
            st.session_state.request_counter += 1
            st.session_state.ws_client.send('setWifiConnectionStatus', {'connected': wifi_connected_toggle}, st.session_state.request_counter)
            st.success(f'WiFi connection status set to: {"wifi_connected" if wifi_connected_toggle else "not_connected"}')
            st.rerun()
    
    with col4:
        if st.button('Emit WiFi Connection Status', use_container_width=True, key='emit_wifi_status_btn'):
            st.session_state.request_counter += 1
            st.session_state.ws_client.send('emitWifiConnectionStatus', {}, st.session_state.request_counter)
            st.info('WiFi Connection Status notification emitted')
            st.rerun()

# Tab 3: Broker
with tab3:
    st.header('Broker Connection Status')
    
    st.subheader('Current Status')
    if st.session_state.broker_connected == 'broker_connected':
        st.success('✓ Broker is Connected')
    else:
        st.warning('✗ Broker is Disconnected')
    
    st.markdown('---')
    st.subheader('Set Broker Connection Status')
    broker_status = st.selectbox(
        'Broker Connected',
        ['broker_connected', 'not_connected'],
        index=0 if st.session_state.broker_connected == 'broker_connected' else 1,
        key='broker_status_select'
    )
    
    col1, col2 = st.columns(2)
    with col1:
        if st.button('Set Broker Status', type='primary', use_container_width=True, key='set_broker_btn'):
            st.session_state.request_counter += 1
            is_connected = (broker_status == 'broker_connected')
            st.session_state.ws_client.send('setBrokerConnected', {'connected': is_connected}, st.session_state.request_counter)
            st.success(f'Broker connected set to: {broker_status}')
            st.rerun()
    
    with col2:
        if st.button('Emit Broker Notification', use_container_width=True, key='emit_broker_btn'):
            st.session_state.request_counter += 1
            st.session_state.ws_client.send('emitBrokerConnected', {}, st.session_state.request_counter)
            st.info('Broker Connected notification emitted')
            st.rerun()

# Tab 4: Logs
with tab4:
    st.header('Live Logs')
    
    if st.button('Clear Logs', key='clear_logs_btn'):
        st.session_state.logs = []
        st.rerun()
    
    # Show last 100 logs in reverse order
    logs_to_show = st.session_state.logs[-100:][::-1]
    
    for log in logs_to_show:
        st.text(log)
    
    # Auto-refresh for logs tab only
    time.sleep(0.5)
    st.rerun()

# Auto-refresh every 2 seconds to update connection status
if not st.session_state.ws_client.connected:
    time.sleep(1)
    if not st.session_state.ws_client.connected:
        st.rerun()
else:
    time.sleep(2)
    st.rerun()
