# async-batch examples

Runnable examples for [async-batch](https://github.com/mzartdev/async-batch).

Run on Node.js 22 or later:

```sh
npm ci
npm run http-stop --silent
npm run http-abort --silent
npm run worker-stop --silent
```

## Stopping an HTTP batch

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
but calls `batch.stop({ mode: BatchStopMode.Abort })` while the first four
requests are in flight. The worker passes the batch's signal to `fetch`, so the
four active requests reject on the client with `AbortError`; the other 16 never
start. This does not undo work the server may already have done.

`batch.abort()` is equivalent; use `batch.abort(reason)` to pass a custom
cancellation reason.

The [test server](./item-server.js) listens only on `127.0.0.1` and shuts down
when the script finishes.
No API credentials or external services are needed to run the demo.

## Stopping from inside a worker

[`worker-stop.js`](./worker-stop.js) checks candidates one at a time
(`concurrency: 1`). When a worker finds a match, it calls `stop()` from its
`BatchContext` and still returns the match. The report marks the matching
task as `Fulfilled` and every later task as `NotStarted`.

In the HTTP stop demo, the caller decides when to stop and calls
`batch.stop()` from outside the batch. Here the worker decides based on the
item it is processing, without needing the batch handle. Both calls let
active work finish rather than cancelling it.

GitHub Actions runs all three examples on Node.js 22 for pull requests and pushes
to `main`.

## License

[MIT](./LICENSE)
