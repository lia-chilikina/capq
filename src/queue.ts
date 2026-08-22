import { createHash } from "node:crypto";
import type { Job, Store } from "./store.ts";

export interface Summary {
  queued: number;
  running: number;
  done: number;
  failed: number;
}

export function jobId(source: string): string {
  return createHash("sha1").update(source).digest("hex").slice(0, 10);
}

export function findJob(store: Store, id: string): Job | undefined {
  return store.jobs.find((job) => job.id === id);
}

export function addJob(store: Store, source: string, now: Date = new Date()): Job {
  const id = jobId(source);
  const existing = findJob(store, id);
  if (existing) {
    return existing;
  }
  const stamp = now.toISOString();
  const job: Job = {
    id,
    source,
    status: "queued",
    attempts: 0,
    caption: null,
    createdAt: stamp,
    updatedAt: stamp,
  };
  store.jobs.push(job);
  return job;
}

export function nextJob(store: Store, now: Date = new Date()): Job | null {
  const job = store.jobs.find((candidate) => candidate.status === "queued");
  if (!job) {
    return null;
  }
  job.status = "running";
  job.attempts += 1;
  job.updatedAt = now.toISOString();
  return job;
}

export function finishJob(
  store: Store,
  id: string,
  caption: string,
  now: Date = new Date(),
): Job | null {
  const job = findJob(store, id);
  if (!job) {
    return null;
  }
  job.status = "done";
  job.caption = caption;
  job.updatedAt = now.toISOString();
  return job;
}

export function failJob(store: Store, id: string, now: Date = new Date()): Job | null {
  const job = findJob(store, id);
  if (!job) {
    return null;
  }
  job.status = "failed";
  job.updatedAt = now.toISOString();
  return job;
}

export function summarize(store: Store): Summary {
  const summary: Summary = { queued: 0, running: 0, done: 0, failed: 0 };
  for (const job of store.jobs) {
    summary[job.status] += 1;
  }
  return summary;
}
