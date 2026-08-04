# capq

A local queue for caption jobs. Every job is a file path; the queue state lives
in one JSON store, so you can inspect it, diff it, or hand it to another script.

```sh
node --experimental-strip-types src/cli.ts add img/ --store q.json
node --experimental-strip-types src/cli.ts next --store q.json
node --experimental-strip-types src/cli.ts done 4f2c1a9b03 --caption "a red kite" --store q.json
```

`next` hands out the oldest queued job and marks it running. `done` and `fail`
close it out. Duplicate paths are ignored, so re-running `add` is safe.

Tests: `node --test --experimental-strip-types`.
