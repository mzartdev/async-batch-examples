import assert from 'node:assert/strict';
import { BatchOutcomeStatus, runBatch } from '@mzartdev/async-batch';

const candidates = ['draft', 'target', 'queued-a', 'queued-b'];
const { result } = runBatch(candidates, (candidate, { stop }) => {
  if (candidate === 'target') {
    stop();
    return candidate;
  }
  return null;
}, { concurrency: 1 });

const report = await result;
assert.deepEqual(report, [
  { status: BatchOutcomeStatus.Fulfilled, value: null },
  { status: BatchOutcomeStatus.Fulfilled, value: 'target' },
  { status: BatchOutcomeStatus.NotStarted },
  { status: BatchOutcomeStatus.NotStarted },
]);

console.table(report.map((outcome, index) => ({
  candidate: candidates[index],
  ...outcome,
})));
