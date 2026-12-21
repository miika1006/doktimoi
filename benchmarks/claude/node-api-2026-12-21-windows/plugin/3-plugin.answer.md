## na-01
Answer: The default is 10 listeners per event. It is not a hard cap: Node still adds more listeners but prints a "possible EventEmitter memory leak" trace warning (MaxListenersExceededWarning) to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. A non-positive value throws a `RangeError`, and `setMaxListeners` takes precedence over `defaultMaxListeners`.
Sources: events.md:1156-1182; process.md:631-641

## na-02
Answer: The default backlog is 511 (not 512). The actual queue length is decided by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:404-447

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: The default `server.keepAliveTimeout` is 5000 ms (5 seconds). A value of 0 turns the keep-alive timeout off. Changing it affects only new connections. https.Server has the same default.
Sources: http.md:1919-1933; http.md:3548-3552; https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes), set by `--max-http-header-size` and overridable per server or request with the `maxHeaderSize` option. Yes, it changed: v13.13.0 raised the default from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606; http.md:3553-3557; http.md:3838-3841

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one, and the default is 16384. Only one of `cost`/`N` may be given. A related limit applies: it is an error when about `128 * N * r > maxmem` (default `maxmem` is 32 * 1024 * 1024).
Sources: crypto.md:5155-5180; crypto.md:5242-5249

## na-07
Answer: Exit code 9, "Invalid Argument": an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4325-4363

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects. Both defaults can be read or changed with `stream.getDefaultHighWaterMark` and `stream.setDefaultHighWaterMark`.
Sources: stream.md:3973-3976; stream.md:3464-3468; stream.md:3478-3481

## na-09
Answer: The default is round-robin (`SCHED_RR`) on all operating systems except Windows, where `SCHED_NONE` leaves distribution to the OS. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). It is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1494-1533; errors.md:2426-2429

## na-11
Answer: `'ax'` works like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag may not work on network file systems.
Sources: fs.md:8283-8309; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2260

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It is also the shorthand for `resolve` with rrtype `'CAA'`.
Sources: dns.md:606-615; dns.md:1301-1307

## na-14
Answer: Port 21.
Sources: url.md:381-405

## na-15
Answer: `'iso-8859-2'`. `latin2` is one of its aliases in the table of encodings supported with full ICU data.
Sources: util.md:1988-1993

## na-16
Answer: `Buffer.allocUnsafe()` uses the shared pool when `size` is at most half of `Buffer.poolSize`. One passage says "less than `Buffer.poolSize >>> 1`", which is 4 KiB with the default pool. The default `Buffer.poolSize` is 8192 bytes, and it can be changed. `Buffer.alloc()` and `allocUnsafeSlow()` never use the pool.
Sources: buffer.md:826-838; buffer.md:867-869; buffer.md:1502-1505; buffer.md:5479-5483

## na-17
Answer: `--max-old-space-size` wins: if it is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note also that V8 options such as `--max-old-space-size` are not supported in the Worker's own `execArgv`.
Sources: worker_threads.md:1175-1189; worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because another process may change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback has an unusual signature.
Sources: fs.md:2728-2784

## na-19
Answer: In the CLI (`--test-concurrency`), the default is `os.availableParallelism() - 1` test files at once. If `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1. In the `run()` API, `concurrency` defaults to `false`, which means one file at a time, and `true` means `os.availableParallelism() - 1`.
Sources: cli.md:2283-2286; test.md:1271-1309

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB at all.
Sources: none (searched all indexed docs, no matches)

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL. "Deploy" appears only in passing, in Corepack's offline workflow and HTTP timeout notes.
Sources: corepack.md:92-100; http.md:1839-1849

## na-23
Answer: NOT DOCUMENTED. The docs describe `server.maxConnections` only as an integer threshold with no stated default. Outside cluster mode, connections past the limit are closed. In cluster mode they are routed to another worker unless `server.dropMaxConnection` is `true`.
Sources: net.md:612-621

## na-24
Answer: NOT DOCUMENTED. The docs list only a browser-compatible `WebSocket` client and show an HTTP `'upgrade'` event example that writes a raw 101 handshake and echoes the socket. They give no built-in WebSocket server API.
Sources: http.md:4236; http.md:712-808

## na-25
Answer: NOT DOCUMENTED. The docs give no default request-body size limit. They document related limits: `maxHeaderSize` of 16 KiB, `requestTimeout` of 300000 ms for receiving the whole request, `headersTimeout`, and `maxRequestsPerSocket`.
Sources: http.md:1839-1849; http.md:1882-1891; http.md:3553-3557