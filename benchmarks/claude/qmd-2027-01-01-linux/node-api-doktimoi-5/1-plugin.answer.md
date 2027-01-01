## na-01
Answer: By default you can register up to 10 listeners for any single event. It is not a hard cap. Node still adds more listeners, but it prints a trace warning to stderr that a "possible EventEmitter memory leak" was detected. The warning's name is `MaxListenersExceededWarning`. You can change the limit per emitter with `emitter.setMaxListeners(n)`, which takes precedence. You can change it for all emitters with `events.defaultMaxListeners`, which also affects emitters created earlier. If that value is not a positive number, a `RangeError` is thrown.
Sources: events.md:1150-1182, events.md:1194-1201

## na-02
Answer: The backlog defaults to 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:402-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket. If new data arrives before then, the regular inactivity timeout (`server.timeout`) is reset.
Sources: http.md:1913-1925, http.md:3548-3552

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with the `--max-http-header-size` CLI option, or per server or request with the `maxHeaderSize` option. It did change: v13.13.0 raised the default from 8 KiB to 16 KiB. Earlier, in v11.4.0 and v10.15.0, the max header size in `http_parser` had been set to 8 KiB.
Sources: cli.md:1594-1606, http.md:3749-3765, errors.md:3287-3302

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You may specify only one of `cost` and `N`.
Sources: crypto.md:5239-5248 (the scrypt/scryptSync options; the same parameters are passed to `crypto.scrypt`, crypto.md:5155-5174)

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: there the default is 16 (objects). You can change these defaults with `stream.setDefaultHighWaterMark(objectMode, value)`.
Sources: stream.md:3456-3481, stream.md:3973-3976

## na-09
Answer: The default is round-robin (`cluster.SCHED_RR`). The primary process accepts connections and spreads them across the workers, with some logic to avoid overloading a worker. This is the default on every OS except Windows. The alternative is `SCHED_NONE`, which leaves distribution to the OS. You can set the policy through `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:90-105, cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. If you set `strict: false`, no error is thrown.
Sources: util.md:1509-1512, errors.md:2418-2429

## na-11
Answer: `'ax'`: like `'a'` (append), but it fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag `x` corresponds to `O_EXCL`, and it might not work on network file systems.
Sources: fs.md:8286-8295, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner). On Windows, only the write permission can be changed, and owner, group and others are not distinguished.
Sources: fs.md:2254-2257, fs.md:2294-2296

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Each resolves `CAA` records to an array of objects, for example `{critical: 0, iodef: ...}` and `{critical: 128, issue: ...}`.
Sources: dns.md:592-615, dns.md:1293-1307

## na-14
Answer: Port 21. If you set the port to the scheme's default, `port` becomes the empty string.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'`. It is listed among the encodings supported by default with full ICU data, and support varies between Node build configurations.
Sources: util.md:1979-1991

## na-16
Answer: `Buffer.allocUnsafe()` slices from the shared pool only when `size` is less than `Buffer.poolSize >>> 1`, which is half the pool size. The default `Buffer.poolSize` is 8192 bytes, so the cutoff is 4 KiB. Other passages phrase this as "less than or equal to half". `Buffer.alloc()` and `Buffer.allocUnsafeSlow()` never use the pool.
Sources: buffer.md:826-838, buffer.md:867-872, buffer.md:1496-1502, buffer.md:5477-5483

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Separately, V8 options such as `--max-old-space-size` are not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1175-1184

## na-18
Answer: It creates a race condition, because other processes may change the file between the check and the open, read or write call. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists()` is also deprecated; use `fs.stat()` or `fs.access()` instead. Its callback is also unusual: it takes a single boolean instead of an `err` first argument.
Sources: fs.md:2711-2760

## na-19
Answer: By default the test runner CLI runs `os.availableParallelism() - 1` test files at once (`--test-concurrency`). Yes, turning isolation off changes it: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1. The default isolation is `'process'`.
Sources: cli.md:2274-2286, cli.md:1129-1141, test.md:1294-1297

## na-20
Answer: No. `basename` treats the suffix as case-sensitive even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:69-109

## na-21
Answer: NOT DOCUMENTED. The terms GraphQL and MongoDB do not appear anywhere in the documentation.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The terms Kubernetes and PostgreSQL do not appear anywhere in the documentation.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs give `server.maxConnections` as an integer but no default. When the threshold is reached, the connection is closed, or in cluster mode it is routed to another worker unless `server.dropMaxConnection` is `true`. Since v21.0.0, a value of `0` drops all connections; before that, `0` meant `Infinity`.
Sources: net.md:601-621, net.md:623-631

## na-24
Answer: NOT DOCUMENTED. The docs only describe a browser-compatible `WebSocket` client global (added in v22.5.0) and the HTTP `'upgrade'` event. The `'upgrade'` example writes a handshake by hand, but no built-in WebSocket server API is documented.
Sources: http.md:4229-4236, http.md:769-787

## na-25
Answer: NOT DOCUMENTED. The docs give no default request body size limit for `http.createServer`. They document related limits: header size 16 KiB, `maxHeadersCount` 2000, and `maxRequestsPerSocket` 0 (no limit). They also mention setting `Content-Length` to limit a response body.
Sources: http.md:426-435, http.md:1818-1826, http.md:1876-1891, http.md:3749-3765