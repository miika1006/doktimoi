## na-01
Answer: The default is 10 listeners for any single event. It is not a hard cap: the emitter still lets you add more listeners, but it prints a "possible EventEmitter memory leak" trace warning to stderr (a `MaxListenersExceededWarning`). You can change the limit for one emitter with `emitter.setMaxListeners(n)`, which takes precedence. You can change it for all emitters with `events.defaultMaxListeners`, which also affects emitters created before the change and throws a `RangeError` if the value is not a positive number.
Sources: events.md:1156-1201

## na-02
Answer: The default `backlog` is 511 (not 512). The actual queue length is set by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default `delay` is 1.
Sources: timers.md:234-248

## na-04
Answer: By default it waits 5000 ms (5 seconds) of inactivity after writing the last response, then destroys the socket (`server.keepAliveTimeout`). New incoming data resets the regular `server.timeout`. A value of 0 turns the keep-alive timeout off. Changing the value only affects new connections. HTTPS servers have the same default.
Sources: http.md:1919-1933; https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can configure it with `--max-http-header-size`, or override it per server or client request with the `maxHeaderSize` option. It did change: v13.13.0 raised the default from 8 KiB to 16 KiB.
Sources: http.md:3757-3764; cli.md:1606; http.md:3838-3841

## na-06
Answer: `cost` must be a power of two greater than one. The default is 16384. The same rule applies to `crypto.scrypt` and `crypto.scryptSync`.
Sources: crypto.md:5159-5160; crypto.md:5242-5244

## na-07
Answer: Exit code 9 (Invalid Argument). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects. You can change these defaults with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3464-3481

## na-09
Answer: The default is round-robin (`SCHED_RR`) on every OS except Windows, where distribution is left to the operating system (`SCHED_NONE`). Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). It is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Strict mode also throws when an argument does not match its configured `type`. Set `strict: false` to avoid these errors.
Sources: util.md:1509-1512; errors.md:2426-2429

## na-11
Answer: `'ax'` works like `'a'` (append) but fails if the path exists. `'ax+'` is the read-and-append version. The `x` flag maps to `O_EXCL` and may not work on network file systems.
Sources: fs.md:8286-8294; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2264

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)`. It resolves `CAA` records.
Sources: dns.md:606-615; dns.md:1301-1307

## na-14
Answer: Port 21. If you set the port to the protocol's default, `url.port` becomes an empty string.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'`. This is listed under the encodings supported by default with full ICU data.
Sources: util.md:1988-1993

## na-16
Answer: The pool is used only when `size` is less than `Buffer.poolSize >>> 1`, which is half the pool size rounded down. Another passage says "less than or equal to half". `Buffer.poolSize` defaults to 8192 bytes. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838; buffer.md:1502

## na-17
Answer: `--max-old-space-size` wins: when it is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options such as `--max-old-space-size` are not supported in the Worker's own `execArgv`.
Sources: worker_threads.md:1180-1182; worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open. Open, read or write the file directly and handle the error if it does not exist. `fs.exists()` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback takes only one boolean, unlike other Node.js callbacks.
Sources: fs.md:2728-2760

## na-19
Answer: By default it runs `os.availableParallelism() - 1` test files at once. Yes, it changes: if isolation is `'none'`, `--test-concurrency` is ignored and concurrency is 1, because all files run in the current process. The default isolation is `'process'`.
Sources: cli.md:2283-2286; test.md:1294-1297

## na-20
Answer: No. `basename` treats the suffix as case-sensitive even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The documents give `server.maxConnections` only as an integer with no default. They describe what happens at the threshold: outside cluster mode the connection is closed, and in cluster mode it is routed to another worker unless `dropMaxConnection` is set. Since v21.0.0, a value of 0 drops all connections (it used to mean Infinity).
Sources: net.md:612-621; net.md:629-631

## na-24
Answer: NOT DOCUMENTED. The documents describe a browser-compatible `WebSocket` client (added in v22.5.0) and show handling the HTTP `'upgrade'` event with a hand-written 101 handshake that just echoes the socket. They do not describe a built-in WebSocket server.
Sources: http.md:4236; http.md:727-767

## na-25
Answer: NOT DOCUMENTED. The documents give header limits (`maxHeaderSize` 16 KiB, `maxHeadersCount` 2000) but no default limit on request body size.
Sources: http.md:3757-3764; http.md:1824-1826; http.md:401-435