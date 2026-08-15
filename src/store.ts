import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

export type JobStatus = "queued" | "running" | "done" | "failed";

export interface Job {
  id: string;
  source: string;
  status: JobStatus;
  attempts: number;
  caption: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Store {
  version: 1;
  jobs: Job[];
}

export function emptyStore(): Store {
  return { version: 1, jobs: [] };
}

export function loadStore(path: string): Store {
  if (!existsSync(path)) {
    return emptyStore();
  }
  const raw = readFileSync(path, "utf8").trim();
  if (raw.length === 0) {
    return emptyStore();
  }
  const parsed = JSON.parse(raw) as Store;
  if (parsed.version !== 1 || !Array.isArray(parsed.jobs)) {
    throw new Error(`store at ${path} is not version 1`);
  }
  return parsed;
}

export function saveStore(path: string, store: Store): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(store, null, 2)}\n`, "utf8");
}
