## na-01
Answer: By default, an EventEmitter prints a warning once more than 10 listeners are added for one event. It is not a hard cap: Node still adds the extra listeners and prints a "possible EventEmitter memory leak" trace warning to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`; `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, which throws a `RangeError` if the value is not a positive number. `setMaxListeners` takes precedence over `defaultMaxListeners`.
Sources: events.md:1015-1024, events.md:1150-1189

## na-02
Answer: 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:409-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are cut down to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: 5000 ms (5 seconds) by default (`server.keepAliveTimeout`, or the `keepAliveTimeout` option of `createServer`). A value of 0 turns the keep-alive timeout off. Changing the value only affects new connections.
Sources: http.md:1913-1933, http.md:3548-3552, https.md:231-233

## na-05
Answer: 16 KiB (16384 bytes). You can change it with `--max-http-header-size`, or with the `maxHeaderSize` option per server or per request. It did change: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764, http.md:3553-3556, cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You may specify only one of `cost` and `N`.
Sources: crypto.md:5150-5165, crypto.md:5242-5247

## na-07
Answer: Exit code 9 (Invalid Argument). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: 65536 bytes (64 KiB). In object mode the default is 16 (objects).
Sources: stream.md:3464-3468, stream.md:3973-3976

## na-09
Answer: By default it uses round-robin (`cluster.SCHED_RR`). It is not the same on every OS: Windows is the exception and leaves distribution to the operating system (`SCHED_NONE`). This holds until libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or with the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that case an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. A value that does not match the configured `type` also throws. With `strict: false` it does not throw.
Sources: util.md:1509-1515, errors.md:2426-2427

## na-11
Answer: `'ax'`, which is like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag may not work on network file systems.
Sources: fs.md:8286-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner). On Windows only the write permission can be changed, and owner, group and others are not distinguished.
Sources: fs.md:2254-2257, fs.md:2294-2296

## na-13
Answer: `resolveCaa(hostname)` (`dnsPromises.resolveCaa`). It returns an array of objects with the certification authority authorization records, e.g. `{critical: 0, iodef: ...}`.
Sources: dns.md:1301-1307

## na-14
Answer: Port 21.
Sources: url.md:388-398

## na-15
Answer: `'iso-8859-2'` (this is in the table of encodings supported with full ICU data).
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the pre-allocated pool only when `size` is less than `Buffer.poolSize >>> 1`, i.e. half the pool size rounded down. The pool size (`Buffer.poolSize`) defaults to 8192 bytes and can be changed. The documentation is inconsistent at the boundary: the same section later says "less than or equal to half". `Buffer.alloc()` never uses the pool.
Sources: buffer.md:832-844, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins. If that command-line flag is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options such as `--max-old-space-size` are not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1175-1182

## na-18
Answer: It creates a race condition, because other processes can change the file between the two calls. The recommended way is to open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated, and its callback takes only a boolean instead of the usual `err` first argument.
Sources: fs.md:2728-2749, fs.md:2754-2758

## na-19
Answer: By default it runs `os.availableParallelism() - 1` test files at a time (`--test-concurrency`). Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1. The default isolation is `'process'`.
Sources: cli.md:2283-2286, test.md:1294-1297

## na-20
Answer: No. The suffix match is case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`, even though Windows treats the two names as the same file.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB; the closest topics are only URL query strings (`querystring`, `URLSearchParams`).
Sources: url.md:778-795, querystring.md:11-20

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL; "deploy" appears only in Corepack's offline workflow and in the HTTP timeout guidance.
Sources: corepack.md:92-100, http.md:1839-1849

## na-23
Answer: NOT DOCUMENTED. The `server.maxConnections` section gives only its type (integer) and what happens when the threshold is reached: outside cluster mode the connection is closed; in cluster mode it is sent to another worker unless `server.dropMaxConnection` is `true`.
Sources: net.md:612-621, net.md:629-631

## na-24
Answer: NOT DOCUMENTED. The documents list only a browser-compatible `WebSocket` client (added in v22.5.0) and an `'upgrade'` event example that writes a 101 handshake by hand and echoes the socket; there is no built-in WebSocket server API. HTTP/2 can turn on the Extended CONNECT protocol (`enableConnectProtocol`) for tunnelling protocols such as WebSockets.
Sources: http.md:4229-4236, http.md:716-767, http2.md:3731-3742

## na-25
Answer: NOT DOCUMENTED. The documents give no default request-body size limit; nearby limits are the 16 KiB header limit, `requestTimeout` (300000 ms), `headersTimeout`, and `maxRequestsPerSocket` (0, meaning no limit).
Sources: http.md:3553-3556, http.md:1839-1849, http.md:1882-1891