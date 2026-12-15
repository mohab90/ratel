import { spawn } from 'node:child_process';

const commands = [
  ['API', ['run', 'dev:api']],
  ['موقع العملاء', ['run', 'dev:web']],
  ['لوحات الإدارة والمقرئ', ['run', 'dev:admin']]
];
const children = commands.map(([name, args]) => {
  const executable = process.platform === 'win32' ? process.env.ComSpec ?? 'cmd.exe' : 'npm';
  const commandArgs = process.platform === 'win32'
    ? ['/d', '/s', '/c', 'npm.cmd', ...args]
    : args;
  const child = spawn(executable, commandArgs, {
    stdio: 'inherit',
    shell: false
  });
  child.on('exit', (code) => {
    if (code && code !== 0) {
      console.error(`${name} توقف برقم ${code}`);
    }
  });
  return child;
});

function stop() {
  for (const child of children) {
    if (!child.killed) child.kill('SIGTERM');
  }
}

process.on('SIGINT', () => {
  stop();
  process.exit(0);
});
process.on('SIGTERM', () => {
  stop();
  process.exit(0);
});

