import { once } from 'node:events';
import { createServer } from 'node:http';
import { setTimeout as delay } from 'node:timers/promises';

export async function startItemServer(firstWaveSize) {
  const firstWave = Promise.withResolvers();
  const pendingResponses = new Map();
  let requestsReceived = 0;
  let holdResponses = true;

  function sendItem(id, response) {
    response.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ id }));
  }

  const server = createServer((request, response) => {
    const match = /^\/items\/(\d+)$/.exec(request.url ?? '');
    if (request.method !== 'GET' || !match) {
      response.writeHead(404).end();
      return;
    }

    const id = Number(match[1]);
    requestsReceived++;
    if (holdResponses) {
      pendingResponses.set(id, response);
    } else {
      sendItem(id, response);
    }
    if (requestsReceived === firstWaveSize) {
      firstWave.resolve();
    }
  });

  server.listen(0, '127.0.0.1');
  await once(server, 'listening');

  return {
    url: `http://127.0.0.1:${server.address().port}`,
    get requestsReceived() {
      return requestsReceived;
    },
    async waitForFirstWave() {
      const deadline = new AbortController();
      try {
        await Promise.race([
          firstWave.promise,
          delay(5000, undefined, { signal: deadline.signal }).then(() => {
            throw new Error(`The local server did not receive the first ${firstWaveSize} requests.`);
          }),
        ]);
      } finally {
        deadline.abort();
      }
    },
    releaseResponses() {
      holdResponses = false;
      // Send responses in reverse input order so the demo can check report order.
      for (const [id, response] of [...pendingResponses].sort(([a], [b]) => b - a)) {
        sendItem(id, response);
      }
      pendingResponses.clear();
    },
    async close() {
      const closed = once(server, 'close');
      server.close();
      server.closeAllConnections();
      await closed;
    },
  };
}
