import http from 'node:http';
import { handleRequest } from './api/query.js';

const port = Number(process.env.PORT || 8787);
const host = process.env.HOST || '127.0.0.1';

const server = http.createServer((req, res) => {
  handleRequest(req, res).catch((error) => {
    res.statusCode = 500;
    res.setHeader('content-type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ ok: false, error: error.message }));
  });
});

server.listen(port, host, () => {
  console.log(`UUMit social content API listening on http://${host}:${port}`);
});
