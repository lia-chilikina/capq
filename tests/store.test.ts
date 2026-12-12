import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { emptyStore, loadStore, saveStore } from "../src/store.ts";

test("missing store loads as empty", () => {
  const dir = mkdtempSync(join(tmpdir(), "capq-store-"));
  assert.deepEqual(loadStore(join(dir, "q.json")), emptyStore());
});

test("blank store file loads as empty", () => {
  const dir = mkdtempSync(join(tmpdir(), "capq-store-"));
  const path = join(dir, "q.json");
  writeFileSync(path, "\n", "utf8");
  assert.deepEqual(loadStore(path), emptyStore());
});

test("unsupported version is rejected", () => {
  const dir = mkdtempSync(join(tmpdir(), "capq-store-"));
  const path = join(dir, "q.json");
  writeFileSync(path, JSON.stringify({ version: 2, jobs: [] }), "utf8");
  assert.throws(() => loadStore(path), /version 1/);
});

test("save creates parent directories", () => {
  const dir = mkdtempSync(join(tmpdir(), "capq-store-"));
  const path = join(dir, "nested", "q.json");
  saveStore(path, emptyStore());
  assert.deepEqual(loadStore(path), emptyStore());
});
