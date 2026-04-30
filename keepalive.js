const { spawn } = require('child_process');
const http = require('http');

function startServer() {
  const child = spawn('npx', ['next', 'dev', '-p', '3000', '-H', '127.0.0.1'], {
    cwd: '/home/z/my-project',
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, NODE_OPTIONS: '--max-old-space-size=4096' },
    detached: false
  });

  child.stdout.on('data', (d) => process.stdout.write(d));
  child.stderr.on('data', (d) => process.stderr.write(d));
  
  child.on('exit', (code) => {
    console.log(`Server exited with code ${code}, restarting in 3s...`);
    setTimeout(startServer, 3000);
  });

  return child;
}

// Start the server
const server = startServer();

// Keep-alive ping every 15 seconds
setInterval(() => {
  http.get('http://127.0.0.1:3000/', (res) => {
    // Server is alive
  }).on('error', () => {
    // Server might be down, it will auto-restart
  });
}, 15000);

// Don't exit
process.on('SIGTERM', () => setTimeout(() => process.exit(1), 1000));
