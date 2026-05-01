// Self-sustaining dev server watcher
// This script keeps the Next.js dev server alive by periodically checking and restarting it

import { execSync, spawn } from 'child_process';
import http from 'http';
import net from 'net';

const PORT = 3000;
const CHECK_INTERVAL = 10000; // 10 seconds
const STARTUP_WAIT = 20000; // 20 seconds for initial startup

function isPortListening(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(2000);
    socket.on('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.on('timeout', () => {
      socket.destroy();
      resolve(false);
    });
    socket.on('error', () => {
      socket.destroy();
      resolve(false);
    });
    socket.connect(port, '127.0.0.1');
  });
}

function makeRequest(url: string): Promise<number> {
  return new Promise((resolve) => {
    const req = http.get(url, { timeout: 5000 }, (res) => {
      resolve(res.statusCode || 0);
    });
    req.on('error', () => resolve(0));
    req.on('timeout', () => { req.destroy(); resolve(0); });
  });
}

function startServer(): void {
  console.log(`[${new Date().toISOString()}] Starting Next.js dev server...`);
  
  // Kill any existing next dev processes
  try {
    execSync('pkill -f "next dev" 2>/dev/null || true');
  } catch {}
  
  setTimeout(() => {
    const child = spawn('npx', ['next', 'dev', '-p', String(PORT), '-H', '::'], {
      cwd: '/home/z/my-project',
      env: { ...process.env, NODE_OPTIONS: '--max-old-space-size=4096' },
      detached: false,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    child.stdout?.on('data', (data: Buffer) => {
      process.stdout.write(data);
    });

    child.stderr?.on('data', (data: Buffer) => {
      process.stderr.write(data);
    });

    child.on('exit', (code) => {
      console.log(`[${new Date().toISOString()}] Server exited with code ${code}`);
    });
  }, 2000);
}

async function main() {
  console.log(`[${new Date().toISOString()}] Watcher started`);
  
  // Initial check
  let listening = await isPortListening(PORT);
  if (!listening) {
    startServer();
    // Wait for startup
    await new Promise(r => setTimeout(r, STARTUP_WAIT));
  }

  // Main loop
  while (true) {
    try {
      listening = await isPortListening(PORT);
      
      if (!listening) {
        console.log(`[${new Date().toISOString()}] Server not responding, restarting...`);
        startServer();
        await new Promise(r => setTimeout(r, STARTUP_WAIT));
      } else {
        // Keep alive by making a request
        await makeRequest(`http://127.0.0.1:${PORT}/`);
      }
    } catch (e) {
      console.error(`[${new Date().toISOString()}] Error:`, e);
    }
    
    await new Promise(r => setTimeout(r, CHECK_INTERVAL));
  }
}

main().catch(console.error);
