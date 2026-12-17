## na-01
Answer: By default an `EventEmitter` allows 10 listeners for any single event. This is not a hard cap. Node still adds more listeners, but it prints a "possible EventEmitter memory leak" trace warning to stderr; the warning's name is `MaxListenersExceededWarning`. To change the limit for one emitter, use `emitter.setMaxListeners(n)`. To change it for all emitters, use `events.defaultMaxListeners`, which must be a positive number or a `RangeError` is thrown. `setMaxListeners` takes precedence over `defaultMaxListeners`.
Sources: events.md:1150-1201

## na-02
Answer: The default backlog is 511 (not 512). The actual queue length is decided by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-243

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds) of inactivity after the last response is written. Setting it to `0` disables the keep-alive timeout. A changed value only affects new connections.
Sources: http.md:1913-1933

## na-05
Answer: The default is 16 KiB. It was raised from 8 KiB to 16 KiB in v13.13.0. You can change it with `--max-http-header-size`, or with the per-server/per-request `maxHeaderSize` option.
Sources: cli.md:1594-1606; http.md:3749-3764

## na-06
Answer: `cost` (alias `N`; only one of the two may be given) must be a power of two greater than one. The default is 16384.
Sources: crypto.md:5159-5163, 5243-5247

## na-07
Answer: Exit code 9 (Invalid Argument). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default is 65536 bytes (64 KiB). Object mode is different: its default is 16 objects. You can read and change the defaults with `stream.getDefaultHighWaterMark()` and `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3456-3470, 3600, 3976

## na-09
Answer: The default is round-robin (`SCHED_RR`): the primary process accepts connections and spreads them across workers. It is not the same on every OS. Windows is the exception and leaves distribution to the operating system (`SCHED_NONE`) until libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`).
Sources: cluster.md:98-115, 879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, which throws an error on unknown arguments or on values that don't match the configured `type`. Setting `strict: false` turns this off. `allowPositionals` defaults to `false` when `strict` is true, and to `true` otherwise.
Sources: util.md:1509-1515

## na-11
Answer: `'ax'` works like `'a'` (append) but fails if the path exists. `'ax+'` is the read-and-append version with the same rule.
Sources: fs.md:8286-8294

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2257, 7919-7920

## na-13
Answer: `dns.resolveCaa(hostname, callback)`. The promise version is `dnsPromises.resolveCaa(hostname)`, and you can also use `resolve()` with `'CAA'`.
Sources: dns.md:437, 592-611, 1293

## na-14
Answer: Port 21.
Sources: url.md:388-397

## na-15
Answer: `'iso-8859-2'`. This is listed among the encodings supported by default with full ICU data; other build configurations may support a different set.
Sources: util.md:1983-1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the pool only when `size` is less than `Buffer.poolSize >>> 1`, which is half the pool size, rounded down. Another passage says "less than or equal to half". The default `Buffer.poolSize` is 8192 bytes, so the cutoff is 4 KiB. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838, 868, 1496-1505

## na-17
Answer: `--max-old-space-size` wins: if it is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1175-1182

## na-18
Answer: It creates a race condition, because another process may change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it doesn't exist. Also, `fs.exists()` is deprecated, and its callback takes a single boolean rather than following the usual err-first pattern.
Sources: fs.md:2744-2758, 5540-5542

## na-19
Answer: On the CLI, `--test-concurrency` defaults to `os.availableParallelism() - 1` test files at once. Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1. For the `run()` API, the `concurrency` option defaults to `false`, which runs one file at a time; `true` runs `os.availableParallelism() - 1`.
Sources: cli.md:2274-2286; test.md:449-451, 1273-1279

## na-20
Answer: No. `basename` matches the suffix case-sensitively, even on Windows. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB at all.
Sources: none (searched all files in docs/ for GraphQL and MongoDB, no matches)

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL; the only built-in database module documented is `node:sqlite`.
Sources: none (searched all files in docs/ for Kubernetes, PostgreSQL and Postgres, no matches)

## na-23
Answer: NOT DOCUMENTED. The documents describe `server.maxConnections` as an integer but give no default. When the threshold is reached, the connection is closed, or in cluster mode routed to another worker. Since v21.0.0, a value of `0` drops all connections; before that, `0` was treated as `Infinity`.
Sources: net.md:601-621; child_process.md:2071

## na-24
Answer: NOT DOCUMENTED. The documents only cover a browser-compatible `WebSocket` client global (stable, can be disabled with `--no-experimental-websocket`) and mention that HTTP connections can be upgraded to protocols such as WebSocket. There is no built-in WebSocket server API.
Sources: globals.md:1150-1168; http.md:1708-1711, 4229-4236

## na-25
Answer: NOT DOCUMENTED. The documents give no default request-body size limit for `http.createServer`; the related documented limit is the 16 KiB maximum header size (`maxHeaderSize`).
Sources: http.md:3749-3764 (searched http.md, http2.md, https.md and net.md for body-size limits)