import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { addJob, failJob, finishJob, jobId, nextJob, summarize } from "../src/queue.ts";
import { emptyStore, loadStore, saveStore } from "../src/store.ts";

test("job ids are stable and short", () => {
  assert.equal(jobId("img/a.png"), jobId("img/a.png"));
  assert.equal(jobId("img/a.png").length, 10);
  assert.notEqual(jobId("img/a.png"), jobId("img/b.png"));
});

test("adding the same path twice keeps one job", () => {
  const store = emptyStore();
  const first = addJob(store, "img/a.png");
  const second = addJob(store, "img/a.png");
  assert.equal(store.jobs.length, 1);
  assert.equal(first.id, second.id);
});

test("next moves the oldest queued job to running", () => {
  const store = emptyStore();
  addJob(store, "img/a.png");
  addJob(store, "img/b.png");
  const job = nextJob(store);
  assert.equal(job?.source, "img/a.png");
  assert.equal(job?.status, "running");
  assert.equal(job?.attempts, 1);
  assert.equal(nextJob(store)?.source, "img/b.png");
  assert.equal(nextJob(store), null);
});

test("done records the caption and closes the job", () => {
  const store = emptyStore();
  const job = addJob(store, "img/a.png");
  nextJob(store);
  const closed = finishJob(store, job.id, "a red kite");
  assert.equal(closed?.status, "done");
  assert.equal(closed?.caption, "a red kite");
  assert.equal(finishJob(store, "missing", "x"), null);
});

test("failed jobs are counted but not requeued", () => {
  const store = emptyStore();
  const job = addJob(store, "img/a.png");
  failJob(store, job.id);
  assert.deepEqual(summarize(store), { queued: 0, running: 0, done: 0, failed: 1 });
  assert.equal(nextJob(store), null);
});

test("store round-trips through disk", () => {
  const dir = mkdtempSync(join(tmpdir(), "capq-"));
  const path = join(dir, "q.json");
  const store = emptyStore();
  addJob(store, "img/a.png");
  saveStore(path, store);
  assert.deepEqual(loadStore(path), store);
  assert.deepEqual(loadStore(join(dir, "absent.json")), emptyStore());
});
