import assert from 'node:assert/strict';
import { setImmediate } from 'node:timers/promises';
import { AsyncBatch, BatchOutcomeStatus } from '@mzartdev/async-batch';
import { fetchItem } from './fetch-item.js';
import { startItemServer } from './item-server.js';

const total = 20;
const concurrency = 4;
const ids = Array.from({ length: total }, (_, index) => index + 1);
const server = await startItemServer(concurrency);

try {
  const started = [];
  // Creating the batch does not send any requests.
  const batch = new AsyncBatch(ids, (id, { signal }) => {
    started.push(id);
    return fetchItem(server.url, id, signal);
  }, { concurrency });

  console.log(`HTTP batch: ${total} requests | concurrency: ${concurrency}`);
  await setImmediate();
  assert.equal(started.length, 0);
  console.log(`Before start(): ${started.length} requests sent`);

  batch.start();
  await server.waitForFirstWave();
  assert.deepEqual(started, ids.slice(0, concurrency));

  // Stop new work without aborting the four requests already in flight.
  batch.stop();
  console.log(`At stop():      ${server.requestsReceived} requests in flight`);

  server.releaseResponses();
  // The report waits for those requests and includes the items that never started.
  const report = await batch.result;
  verifyReport(report);

  const completed = report.filter(({ status }) => status === BatchOutcomeStatus.Fulfilled).length;
  const notStarted = report.filter(({ status }) => status === BatchOutcomeStatus.NotStarted).length;
  console.log(`After stop():   ${completed} completed, ${notStarted} never started`);
  console.log('Report order:   preserved');
} finally {
  await server.close();
}

function verifyReport(report) {
  assert.equal(server.requestsReceived, concurrency);
  assert.deepEqual(report, ids.map((id) => id <= concurrency
    ? { status: BatchOutcomeStatus.Fulfilled, value: { id } }
    : { status: BatchOutcomeStatus.NotStarted }));
}
