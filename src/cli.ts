#!/usr/bin/env node
import { parseArgs } from "node:util";

import { loadStore, saveStore } from "./store.ts";
import { addJob, failJob, finishJob, nextJob, summarize } from "./queue.ts";

const USAGE = `capq - caption job queue

  capq add <path...>              queue one or more paths
  capq next                       take the oldest queued job
  capq done <id> --caption <text> store the caption
  capq fail <id>                  mark the job failed
  capq list                       print jobs and counts

Options:
  --store <path>   JSON store location (default q.json)
`;

function main(argv: string[]): number {
  if (argv.length === 0) {
    process.stderr.write(USAGE);
    return 2;
  }
  if (argv[0] === "-h" || argv[0] === "--help") {
    process.stdout.write(USAGE);
    return 0;
  }

  const command = argv[0];
  const { values, positionals } = parseArgs({
    args: argv.slice(1),
    options: {
      store: { type: "string", default: "q.json" },
      caption: { type: "string" },
    },
    allowPositionals: true,
  });

  const storePath = values.store as string;
  const store = loadStore(storePath);

  switch (command) {
    case "add": {
      if (positionals.length === 0) {
        process.stderr.write("capq add needs at least one path\n");
        return 2;
      }
      const jobs = positionals.map((source) => addJob(store, source));
      saveStore(storePath, store);
      for (const job of jobs) {
        process.stdout.write(`${job.id}\t${job.status}\t${job.source}\n`);
      }
      return 0;
    }
    case "next": {
      const job = nextJob(store);
      saveStore(storePath, store);
      if (!job) {
        process.stdout.write("queue empty\n");
        return 1;
      }
      process.stdout.write(`${job.id}\t${job.source}\n`);
      return 0;
    }
    case "done": {
      const id = positionals[0];
      const caption = values.caption as string | undefined;
      if (!id || !caption) {
        process.stderr.write("capq done needs <id> and --caption\n");
        return 2;
      }
      const job = finishJob(store, id, caption);
      saveStore(storePath, store);
      if (!job) {
        process.stderr.write(`unknown job ${id}\n`);
        return 1;
      }
      process.stdout.write(`${job.id}\tdone\n`);
      return 0;
    }
    case "fail": {
      const id = positionals[0];
      if (!id) {
        process.stderr.write("capq fail needs <id>\n");
        return 2;
      }
      const job = failJob(store, id);
      saveStore(storePath, store);
      if (!job) {
        process.stderr.write(`unknown job ${id}\n`);
        return 1;
      }
      process.stdout.write(`${job.id}\tfailed\n`);
      return 0;
    }
    case "list": {
      for (const job of store.jobs) {
        process.stdout.write(`${job.id}\t${job.status}\t${job.source}\n`);
      }
      const counts = summarize(store);
      process.stdout.write(
        `${counts.queued} queued, ${counts.running} running, ${counts.done} done, ${counts.failed} failed\n`,
      );
      return 0;
    }
    default: {
      process.stderr.write(`unknown command ${command}\n`);
      return 2;
    }
  }
}

process.exitCode = main(process.argv.slice(2));
