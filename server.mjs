import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { execFile } from 'node:child_process';
import { createHandler } from './server/handler.mjs';
const base = fileURLToPath(new URL('.', import.meta.url));
const root = join(base, 'public'),
  home = process.env.LIANJING_DATA || join(base, 'data');
const port = Number(process.env.LIANJING_PORT || 4289);
const host = '127.0.0.1:' + port;
export const handleRequest = createHandler({ port, root, home });
const server = http.createServer(handleRequest);
const open = () => {
  if (process.argv.includes('--open'))
    execFile('rundll32.exe', ['url.dll,FileProtocolHandler', 'http://' + host + '/']);
};
server.on('error', async (e) => {
  if (e.code === 'EADDRINUSE') {
    try {
      if ((await (await fetch('http://' + host + '/api/status')).json()).app === 'lianjing') {
        open();
        return;
      }
    } catch {}
  }
  console.error('启动失败，请检查端口 ' + port + ' 是否被占用。');
  process.exitCode = 1;
});
if (process.env.LIANJING_TEST !== '1')
  server.listen(port, '127.0.0.1', () => {
    console.log('帘境   http://' + host + '/    请保留此窗口，关闭窗口可停止服务。');
    open();
  });
