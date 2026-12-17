# async-batch examples

## Stopping an HTTP batch

Run on Node.js 22 or later:

```sh
npm ci
npm run http-stop --silent
npm run http-abort --silent
```

[`http-stop.js`](./http-stop.js) schedules 20 HTTP requests using
[`@mzartdev/async-batch`](https://www.npmjs.com/package/@mzartdev/async-batch).
A local server holds the first four responses until the batch calls `stop()`.
Those four requests complete; the other 16 never start. The script checks
that the report preserves input order.

### Library usage

The demo's server only controls when responses are sent. The batch API is:

```js
import { AsyncBatch } from '@mzartdev/async-batch';

const batch = new AsyncBatch(ids, fetchItem, { concurrency: 4 });
batch.start();

await server.waitForFirstWave();
batch.stop(); // Let active requests finish without starting more.
server.releaseResponses();

const report = await batch.result;
```

## Aborting an HTTP batch

[`http-abort.js`](./http-abort.js) uses the same server and concurrency limit,
but calls `batch.abort()` while the first four requests are in flight. The
worker passes the batch's signal to `fetch`, so the four active requests reject
on the client with `AbortError`; the other 16 never start. This does not undo
work the server may already have done.

The [test server](./item-server.js) listens only on `127.0.0.1` and shuts down
when the script finishes.
No API credentials or external services are needed to run the demo.

GitHub Actions runs both examples on Node.js 22 for pull requests and pushes
to `main`.

## License

[MIT](./LICENSE)
