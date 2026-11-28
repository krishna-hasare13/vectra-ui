/**
 * Cross-platform launcher for `npm start` that respects HOST and PORT
 * environment variables provided by evaluators or hosting environments.
 */
import { spawn } from 'node:child_process';

const host = process.env.HOST || '0.0.0.0';
const port = process.env.PORT || '5173';

const isWindows = process.platform === 'win32';
const npxCmd = isWindows ? 'npx.cmd' : 'npx';

const child = spawn(npxCmd, ['vite', '--host', host, '--port', String(port)], {
  stdio: 'inherit',
  shell: true,
});

child.on('exit', (code) => {
  process.exit(code ?? 0);
});
