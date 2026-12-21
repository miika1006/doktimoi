## na-01
Answer: By default, an event can have up to 10 listeners. Adding more is allowed, because this is not a hard cap. Node prints a "possible EventEmitter memory leak" trace warning (`MaxListenersExceededWarning`) to stderr. You can change the limit per emitter with `emitter.setMaxListeners(n)`, which takes precedence. You can change it for all emitters with `events.defaultMaxListeners`, which throws a `RangeError` if the value is not a positive number.
Sources: events.md:1156-1201

## na-02
Answer: The default backlog is 511 (not 512). The OS sets the actual length through settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: The default `keepAliveTimeout` is 5000 ms (5 seconds) of inactivity after the last response is written. After that the socket is destroyed.
Sources: http.md:3548-3552; https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with `--max-http-header-size` or the per-server or per-request `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3757-3764; http.md:3553-3559; cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. Only one of `cost` and `N` may be given.
Sources: crypto.md:5242-5247

## na-07
Answer: Exit code 9 (Invalid Argument). It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4363

## na-08
Answer: The default `highWaterMark` is 65536 (64 KiB). Object mode differs: its default is 16. You can change the defaults with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3464-3481

## na-09
Answer: The default is round-robin (`SCHED_RR`) on every OS except Windows, where the policy is `SCHED_NONE` (the OS decides). You can set it with `cluster.schedulingPolicy` or with the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false`, no error is thrown.
Sources: util.md:1509-1515; errors.md:2426-2429

## na-11
Answer: Use `'ax'`, which works like `'a'` but fails if the path exists. `'ax+'` is the same for reading and appending. The exclusive flag may not work on network file systems.
Sources: fs.md:8286-8297; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200`.
Sources: fs.md:2254-2260

## na-13
Answer: `dns.resolveCaa()` (`dnsPromises.resolveCaa(hostname)` in the promises API) resolves CAA records.
Sources: dns.md:1301-1307

## na-14
Answer: Port 21.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'`. This is listed among the encodings supported by default with full ICU data.
Sources: util.md:1988-1991

## na-16
Answer: The pool is used only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). Another passage in the same section says "less than or equal to half". `Buffer.alloc()` never uses the pool. The default `Buffer.poolSize` is 8192 bytes, and it can be changed.
Sources: buffer.md:826-830; buffer.md:832-838; buffer.md:1502-1505

## na-17
Answer: The command-line `--max-old-space-size` wins over the Worker's `resourceLimits.maxOldGenerationSizeMb`. You also cannot pass `--max-old-space-size` through the Worker's `execArgv`, because V8 options are not supported there.
Sources: worker_threads.md:1180-1189; worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated, and its callback is inconsistent: it takes only a boolean, with no `err` argument.
Sources: fs.md:2754-2782; fs.md:2728; fs.md:2745-2749

## na-19
Answer: By default, `os.availableParallelism() - 1` test files run at once. Yes, it changes: if `--experimental-test-isolation` is `'none'`, `--test-concurrency` is ignored and only one file runs at a time.
Sources: cli.md:2283-2286

## na-20
Answer: No. `basename` matches the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents never mention GraphQL or MongoDB.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL. The only deployment-related text is Corepack's offline workflow (running `corepack pack` while preparing a deploy image).
Sources: corepack.md:92-100

## na-23
Answer: NOT DOCUMENTED. The docs give no default for `server.maxConnections`. They describe what happens at the threshold: outside cluster mode the connection is closed, and in cluster mode it is routed to another worker unless `dropMaxConnection` is set. Since v21.0.0, a value of `0` drops all connections; before that, 0 meant Infinity.
Sources: net.md:612-621; net.md:629-631

## na-24
Answer: NOT DOCUMENTED. No built-in WebSocket server API is documented. The docs describe a browser-compatible `WebSocket` client, which is stable and can be disabled with `--no-experimental-websocket`. They also give an example of handling the HTTP `'upgrade'` event by writing a raw 101 handshake to the socket.
Sources: globals.md:1165-1168; http.md:4236; http.md:712-767

## na-25
Answer: NOT DOCUMENTED. The docs state no default limit on request body size. The related limits they give are headers (`maxHeaderSize`, 16 KiB) and timeouts (`requestTimeout` 300000 ms, `headersTimeout`).
Sources: http.md:3553-3559; http.md:1839-1849; http.md:1793-1796