## na-01
Answer: The default is 10 listeners for any single event. It is not a hard cap: Node still adds more listeners but prints a "possible EventEmitter memory leak" warning (`MaxListenersExceededWarning`) to stderr. You can change the limit per emitter with `emitter.setMaxListeners(n)`, which takes precedence, or for all emitters with `events.defaultMaxListeners`. The value must be a positive number, otherwise a `RangeError` is thrown.
Sources: events.md:1150-1201

## na-02
Answer: 511 (not 512). The actual queue length is decided by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:402-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: 5000 ms (5 seconds), set by `server.keepAliveTimeout` or the `keepAliveTimeout` option of `http.createServer`. After the last response is written, the server waits this long for more incoming data before it destroys the socket.
Sources: http.md:3548-3552; https.md:231-233

## na-05
Answer: 16 KiB (16384 bytes). You can change it with `--max-http-header-size` or the per-server/per-request `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764; http.md:3553-3556; cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You may give only one of `cost` and `N`.
Sources: crypto.md:5150-5165; crypto.md:5242-5247

## na-07
Answer: Exit code 9 (Invalid Argument). It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4363

## na-08
Answer: The default is 65536 bytes (64 KiB). Object mode differs: its default is 16 (objects). You can change the defaults with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3456-3481

## na-09
Answer: The default is round-robin (`cluster.SCHED_RR`) on every OS except Windows, where distribution is left to the OS (`SCHED_NONE`). You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and then an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` no error is thrown.
Sources: util.md:1494-1515; errors.md:2418-2429

## na-11
Answer: `'ax'` (like `'a'` but fails if the path exists). `'ax+'` does the same for reading and appending.
Sources: fs.md:8281-8297

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200`. On Windows only the write permission can be changed, and owner, group and others are not distinguished.
Sources: fs.md:2248-2260; fs.md:2289-2296

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It returns objects such as `{critical: 0, iodef: ...}` and `{critical: 128, issue: ...}`.
Sources: dns.md:592-615; dns.md:1293-1307

## na-14
Answer: 21.
Sources: url.md:370-401

## na-15
Answer: `'iso-8859-2'`.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). The `Buffer.alloc` comparison passage says "less than or equal to half". The default `Buffer.poolSize` is 8192 bytes, and you can change it.
Sources: buffer.md:826-838; buffer.md:1496-1505

## na-17
Answer: `--max-old-space-size` wins. If it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`. V8 options like `--max-old-space-size` are also not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1148-1152; worker_threads.md:1175-1189

## na-18
Answer: It creates a race condition, because another process may change the file between the check and the `open`/`readFile`/`writeFile` call. Open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback takes only one boolean parameter, unlike other Node callbacks.
Sources: fs.md:2711-2782

## na-19
Answer: The default is `os.availableParallelism() - 1` test files at a time (set with `--test-concurrency`). Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1.
Sources: cli.md:2274-2286

## na-20
Answer: No. `basename` compares the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`, even though Windows treats the two names as the same file.
Sources: path.md:69-109

## na-21
Answer: NOT DOCUMENTED. GraphQL and MongoDB do not appear anywhere in the documentation.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Kubernetes and PostgreSQL do not appear; the only deployment-related text is Corepack's offline workflow (`corepack pack` while preparing a deploy image) and HTTP timeout advice for servers deployed without a reverse proxy.
Sources: corepack.md:90-100; http.md:1828-1849

## na-23
Answer: NOT DOCUMENTED. The docs give the type ({integer}) and the behaviour when the threshold is reached (the connection is closed, or in cluster mode routed to another worker unless `dropMaxConnection` is `true`), and say that since v21.0.0 a value of `0` drops all connections instead of meaning Infinity, but they give no default value.
Sources: net.md:601-631; net.md:299-317

## na-24
Answer: NOT DOCUMENTED. The docs list only a browser-compatible `WebSocket` client (added in v22.5.0) and an example where an HTTP server's `'upgrade'` event writes a raw "101 Web Socket Protocol Handshake" and echoes the socket, which is not a full WebSocket server; HTTP/2 Extended CONNECT (`enableConnectProtocol`) is mentioned as a way to tunnel protocols such as WebSockets.
Sources: http.md:4229-4236; http.md:706-808; http2.md:3729-3774

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` options define no body-size limit; the related limits are `maxHeaderSize` (default 16384 bytes), `requestTimeout` (default 300000 ms) and `headersTimeout` (default 60000 ms).
Sources: http.md:3517-3577; http.md:1828-1849