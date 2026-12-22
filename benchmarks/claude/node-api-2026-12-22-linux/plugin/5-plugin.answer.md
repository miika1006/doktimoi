## na-01
Answer: By default you can register 10 listeners per event. It is not a hard cap: the EventEmitter still lets you add more listeners, but it prints a "possible EventEmitter memory leak" trace warning to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. That value must be a positive number, otherwise a RangeError is thrown. The `--trace-warnings` flag shows the stack trace for the warning.
Sources: events.md:1156-1172, events.md:1194-1195

## na-02
Answer: The backlog defaults to 511 (not 512). The OS sets the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: `keepAliveTimeout` defaults to 5000 ms. This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:3548-3552

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with the `--max-http-header-size` CLI option, or with the `maxHeaderSize` option for individual servers and client requests. Yes, it changed: in v13.13.0 the default went up from 8 KiB to 16 KiB.
Sources: http.md:3757-3764, cli.md:1606, http.md:3838-3841

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. Only one of `cost` and `N` may be given.
Sources: crypto.md:5159-5160 (crypto.scrypt), crypto.md:5242-5249

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default highWaterMark is 65536 bytes (64 KiB). Object mode differs: its default is 16 (objects). You can change the defaults with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3464-3468, stream.md:3478-3481

## na-09
Answer: The default is round-robin (`SCHED_RR`) on every OS except Windows. On Windows, distribution is left to the operating system. The docs say Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles without a large performance hit. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). It is fixed once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, so an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false`, no error is thrown.
Sources: util.md:1509-1512, errors.md:2426-2427

## na-11
Answer: `'ax'` works like `'a'` (open for appending) but fails if the path exists. `'ax+'` is the same for reading and appending.
Sources: fs.md:8286-8294

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner). On Windows only the write permission can be changed, and owner, group and others are not distinguished.
Sources: fs.md:2254-2257, fs.md:2293-2296

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve CAA records.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: 21.
Sources: url.md:389-398

## na-15
Answer: `'iso-8859-2'`. This is from the table of encodings supported by default with full ICU data; different build configurations support different sets of encodings.
Sources: util.md:1983-1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the pool only for small sizes. One passage says "less than `Buffer.poolSize >>> 1`" (half the pool size, rounded down); another says "less than or equal to half `Buffer.poolSize`". `Buffer.alloc()` never uses the pool. `Buffer.poolSize` defaults to 8192 bytes and can be changed.
Sources: buffer.md:826-838, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins. If it is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`. Also, you cannot pass V8 options like `--max-old-space-size` through the Worker's `execArgv`.
Sources: worker_threads.md:1180-1182, worker_threads.md:1148-1150

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it doesn't exist. `fs.exists` is also deprecated; the docs say to use `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2728, fs.md:2754-2758

## na-19
Answer: By default, `os.availableParallelism() - 1` test files run at the same time (`--test-concurrency`). Yes, it changes: with `--experimental-test-isolation=none` the flag is ignored and concurrency is 1, because all test files run in the current process.
Sources: cli.md:2283-2286, test.md:1294-1297

## na-20
Answer: No. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`, because the suffix is compared case-sensitively even on Windows.
Sources: path.md:96-107

## na-21
Answer: NOT DOCUMENTED. The documents never mention GraphQL or MongoDB.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents never mention Kubernetes or PostgreSQL.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs give no default; they say that when the connection count reaches `maxConnections`, the connection is closed (or, in cluster mode, routed to another worker by default), and since v21.0.0 a value of 0 drops all incoming connections instead of meaning Infinity.
Sources: net.md:612-621

## na-24
Answer: NOT DOCUMENTED. The docs only list a browser-compatible `WebSocket` client (added in v22.5.0) and an HTTP `'upgrade'` example that sends a handshake and echoes the socket, not a full WebSocket server.
Sources: http.md:4236, http.md:769-808

## na-25
Answer: NOT DOCUMENTED. The HTTP docs give header-size limits (`maxHeaderSize` 16 KiB, `maxHeadersCount` 2000) and `maxRequestsPerSocket`, but no default limit on request body size.
Sources: http.md:3757-3764, http.md:1824-1826, http.md:1882-1891