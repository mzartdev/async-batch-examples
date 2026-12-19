import assert from 'node:assert/strict';
import { AsyncBatch, BatchOutcomeStatus, BatchStopMode } from '@mzartdev/async-batch';
import { fetchItem } from './fetch-item.js';
import { startItemServer } from './item-server.js';

const total = 20;
const concurrency = 4;
const ids = Array.from({ length: total }, (_, index) => index + 1);
const server = await startItemServer(concurrency);

try {
  console.log(`HTTP batch: ${total} requests | concurrency: ${concurrency}`);
  const batch = new AsyncBatch(ids, (id, { signal }) => {
    // Forward the batch signal to fetch; the timeout only bounds the demo.
    return fetchItem(server.url, id, AbortSignal.any([signal, AbortSignal.timeout(10000)]));
  }, { concurrency });

  batch.start();
  await server.waitForFirstWave();

  // The server holds its responses, so all four fetches are still in flight.
  batch.stop({ mode: BatchStopMode.Abort });
  console.log(`At stop (abort mode):    ${server.requestsReceived} requests in flight`);

  const report = await batch.result;
  verifyReport(report);

  const aborted = report.filter(({ status }) => status === BatchOutcomeStatus.Rejected).length;
  const notStarted = report.filter(({ status }) => status === BatchOutcomeStatus.NotStarted).length;
  console.log(`After stop (abort mode): ${aborted} aborted, ${notStarted} never started`);
} finally {
  await server.close();
}

function verifyReport(report) {
  assert.equal(server.requestsReceived, concurrency);
  assert.equal(report.length, total);
  for (const [index, outcome] of report.entries()) {
    if (index < concurrency) {
      assert.equal(outcome.status, BatchOutcomeStatus.Rejected);
      assert.equal(outcome.reason?.name, 'AbortError');
    } else {
      assert.equal(outcome.status, BatchOutcomeStatus.NotStarted);
    }
  }
}
