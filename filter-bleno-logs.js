#!/usr/bin/env node

// Filter script to remove verbose bleno native logs
// Usage: node filter-bleno-logs.js <command>

const { spawn } = require('child_process');

const args = process.argv.slice(2);
const command = args[0];
const commandArgs = args.slice(1);

const child = spawn(command, commandArgs, {
  stdio: ['inherit', 'pipe', 'pipe'],
  shell: true
});

// Patterns to filter out
const filterPatterns = [
  /BlenoMac::/,
  /napiArrayToCBMutable/,
  /napiToCBMutable/,
  /napiToCBCharacteristic/,
  /napiToCBDescriptor/,
  /napiToCBAttribute/,
  /napiArrayToUUID/,
  /peripheralManagerDidAddService/,
  /CBMutableService/,
  /CBMutableCharacteristic/,
  /CBMutableDescriptor/,
  /SubscribedCentrals/,
  /^\s*"<CBMutable/,
  /^\s*\)> \(null\)/,
  /^\d{4}-\d{2}-\d{2}/, // Date timestamps from NSLog
];

// Track if we're in a multi-line log block
let inBlock = false;
let stdoutBuffer = '';
let stderrBuffer = '';

function shouldFilter(line) {
  // Check if line starts a block
  if (/peripheralManagerDidAddService/.test(line)) {
    inBlock = true;
    return true;
  }
  
  // Check if line ends a block
  if (inBlock && /\)> \(null\)/.test(line)) {
    inBlock = false;
    return true;
  }
  
  // If we're in a block, filter everything
  if (inBlock) {
    return true;
  }
  
  // Check other patterns
  return filterPatterns.some(pattern => pattern.test(line));
}

function processBuffer(buffer, isStderr) {
  const lines = buffer.split('\n');
  const remaining = lines.pop() || ''; // Last line might be incomplete
  
  lines.forEach(line => {
    if (line.trim() && !shouldFilter(line)) {
      if (isStderr) {
        process.stderr.write(line + '\n');
      } else {
        process.stdout.write(line + '\n');
      }
    }
  });
  
  return remaining;
}

// Handle stdout
child.stdout.on('data', (data) => {
  stdoutBuffer += data.toString();
  stdoutBuffer = processBuffer(stdoutBuffer, false);
});

// Handle stderr
child.stderr.on('data', (data) => {
  stderrBuffer += data.toString();
  stderrBuffer = processBuffer(stderrBuffer, true);
});

child.on('exit', (code) => {
  process.exit(code || 0);
});

