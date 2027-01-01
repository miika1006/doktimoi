## na-01
Answer: By default, a warning is printed once more than 10 listeners are added for a single event. This is not a hard cap. More listeners can still be added, and Node writes a "possible EventEmitter memory leak" trace warning to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`; `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, which throws a `RangeError` if the value is not a positive number. `setMaxListeners` takes precedence over `defaultMaxListeners`.
Sources: events.md:1018-1022, events.md:1155-1172

## na-02
Answer: 511 (not 512). The actual queue length is set by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:421-424

## na-03
Answer: If `delay` is larger than `2147483647` or less than `1`, it is set to `1`. Non-integer delays are truncated to an integer. The default delay is `1`.
Sources: timers.md:235-243

## na-04
Answer: 5000 ms (5 seconds) of inactivity after the last response is written, then the socket is destroyed. New data resets the regular inactivity timeout (`server.timeout`). A value of `0` turns off the keep-alive timeout.
Sources: http.md:1915-1930, http.md:3548-3552

## na-05
Answer: 16384 bytes (16 KiB). You can set it with `--max-http-header-size` or the server's `maxHeaderSize` option. Yes, it changed: v13.13.0 raised the default from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606, http.md:3553-3556, http.md:3759-3761

## na-06
Answer: `cost` (alias `N`; you may pass only one of the two) must be a power of two greater than one. The default is `16384`. It is also limited by `maxmem`: it is an error when roughly `128 * N * r > maxmem`, and `maxmem` defaults to `32 * 1024 * 1024`.
Sources: crypto.md:5158-5167

## na-07
Answer: Exit code `9` (Invalid Argument). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4325-4357

## na-08
Answer: 65536 bytes (64 KiB) by default. Object mode differs: its default is `16` (objects).
Sources: stream.md:3456-3468

## na-09
Answer: By default it uses round-robin (`cluster.SCHED_RR`) on every OS except Windows. On Windows the distribution is left to the OS (`SCHED_NONE`), until libuv can distribute IOCP handles without a large performance hit. You can set this with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:879-897

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an error is thrown for unknown arguments or for arguments that don't match the configured `type`. Set `strict: false` to allow them. `allowPositionals` defaults to `false` when strict and `true` otherwise.
Sources: util.md:1509-1515, errors.md:2399-2401

## na-11
Answer: `'ax'`. It works like `'a'` (append) but fails if the path exists.
Sources: fs.md:8289

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2249-2255, fs.md:7920-7922

## na-13
Answer: `dns.resolveCaa()`, which corresponds to rrtype `'CAA'` (CA authorization records).
Sources: dns.md:436-438

## na-14
Answer: 21.
Sources: url.md:380-398

## na-15
Answer: `'iso-8859-2'`. `'latin2'` is one of its aliases, in the table of encodings supported with full ICU data.
Sources: util.md:1985-1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the pre-allocated pool only when `size` is less than `Buffer.poolSize >>> 1`, which is half the pool size rounded down. `Buffer.poolSize` defaults to `8192` bytes and can be changed. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-835, buffer.md:1495-1505

## na-17
Answer: `--max-old-space-size` wins. If that command-line flag is set, it overrides `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1175-1182

## na-18
Answer: It creates a race condition, because another process may change the file between the two calls. Open, read or write the file directly and handle the error if it doesn't exist. `fs.exists` is also deprecated in favour of `fs.stat()` or `fs.access()`, and its callback takes a single boolean instead of the usual `err` first argument.
Sources: fs.md:2711-2753

## na-19
Answer: By default the CLI runs `os.availableParallelism() - 1` test files at once. Yes, it changes: if `--experimental-test-isolation` is set to `'none'`, the `--test-concurrency` flag is ignored and concurrency is one. With `isolation: 'none'`, all test files run in the current process; the default isolation is `'process'`.
Sources: cli.md:2274-2287, test.md:1294-1297

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, even though Windows treats file names case-insensitively. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-106

## na-21
Answer: NOT DOCUMENTED. Searches for GraphQL and MongoDB returned nothing in the corpus.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Searches for Kubernetes and PostgreSQL returned nothing in the corpus.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs only say that once connections reach `server.maxConnections`, the server drops new connections and emits `'drop'`; no default value appears.
Sources: net.md:298-312, child_process.md:2071-2072

## na-24
Answer: NOT DOCUMENTED. The docs describe a global `WebSocket` that is a browser-compatible client implementation (stable, can be turned off with `--no-experimental-websocket`). The only server-side material is an `http` `'upgrade'` event example that writes a 101 handshake and echoes the socket; it is not a WebSocket server API.
Sources: globals.md:1150-1169, http.md:720-745

## na-25
Answer: NOT DOCUMENTED. The docs list no default limit on request body size; the nearby limit they do document is `maxHeaderSize`, 16 KiB for headers.
Sources: http.md:429-432, http.md:3553-3556