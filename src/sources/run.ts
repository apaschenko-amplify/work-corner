import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export async function run(command: string, args: string[], options: { input?: string; timeoutMs?: number } = {}): Promise<string> {
  if (options.input !== undefined) {
    return runWithInput(command, args, options.input, options.timeoutMs);
  }
  const { stdout } = await execFileAsync(command, args, {
    maxBuffer: 64 * 1024 * 1024,
    timeout: options.timeoutMs ?? 60_000,
  });
  return stdout;
}

function runWithInput(command: string, args: string[], input: string, timeoutMs = 60_000): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = execFile(command, args, { maxBuffer: 64 * 1024 * 1024, timeout: timeoutMs }, (error, stdout, stderr) => {
      if (error) {
        reject(new Error(`${command} failed: ${stderr.trim() || error.message}`));
        return;
      }
      resolve(stdout);
    });
    child.stdin?.end(input);
  });
}
