## na-01
Answer: The default is 10 listeners per event. Above that, Node prints a "possible EventEmitter memory leak" trace warning to stderr (`MaxListenersExceededWarning`). It is not a hard limit: more listeners can still be added. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. A non-positive value throws `RangeError`, and `setMaxListeners` takes precedence over `events.defaultMaxListeners`.
Sources: events.md:1150-1201

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:402-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: 5000 ms (5 seconds) by default, set by `keepAliveTimeout` / `server.keepAliveTimeout`. This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:3548-3552, https.md:225-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with `--max-http-header-size`, or per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606, http.md:3749-3764, http.md:3553-3556

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You can give `cost` or `N`, not both.
Sources: crypto.md:5242-5247 (same text for crypto.scrypt at crypto.md:5159-5160)

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default is 65536 bytes (64 KiB), or 16 objects in `objectMode`. You can read or change the defaults with `stream.getDefaultHighWaterMark(objectMode)` and `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3464-3481, stream.md:3597-3600

## na-09
Answer: By default it uses round-robin (`SCHED_RR`) on every OS except Windows, where the default leaves distribution to the operating system. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an undeclared argument throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1515, errors.md:2418-2429

## na-11
Answer: `'ax'` works like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading and appending.
Sources: fs.md:8286-8295

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2250-2258

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve `CAA` records.
Sources: dns.md:592-615, dns.md:1293-1307

## na-14
Answer: Port 21.
Sources: url.md:381-396

## na-15
Answer: `'iso-8859-2'`. `latin2` is listed as one of its aliases among the encodings supported with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `allocUnsafe` (and `Buffer.from(array/string)` and `Buffer.concat()`) use the pool only when `size` is less than `Buffer.poolSize >>> 1`, i.e. half the pool size. The `Buffer.alloc` section phrases this as "less than or equal to half". `Buffer.alloc` never uses the pool. `Buffer.poolSize` defaults to 8192 bytes and can be modified.
Sources: buffer.md:826-838, buffer.md:1496-1505

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note also that V8 options such as `--max-old-space-size` are not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1175-1189

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback has a non-standard single boolean parameter.
Sources: fs.md:2728-2782

## na-19
Answer: The default is `os.availableParallelism() - 1` test files at a time (`--test-concurrency`). Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1.
Sources: cli.md:2274-2286

## na-20
Answer: No. The suffix match is case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:69-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB. They only cover generic building blocks such as `net.connect`/`createConnection`, the HTTP/HTTP2 clients and `querystring`.
Sources: net.md:1458-1509, http2.md:139-168, querystring.md:11-20

## na-22
Answer: NOT DOCUMENTED. Neither Kubernetes nor PostgreSQL appears in the documents. The only deployment-related text is Corepack's offline `corepack pack` advice for deploy images and an HTTP note about servers deployed without a reverse proxy.
Sources: corepack.md:90-100, http.md:1839-1849

## na-23
Answer: NOT DOCUMENTED. The section gives the type ({integer}) but no default. It says that when the threshold is reached, connections are closed outside cluster mode, or routed to another worker in cluster mode unless `server.dropMaxConnection` is true. Since v21.0.0, a value of `0` drops all connections (it used to mean `Infinity`).
Sources: net.md:601-631, net.md:299-317

## na-24
Answer: NOT DOCUMENTED. The documents describe a browser-compatible `WebSocket` (a client) and an HTTP `'upgrade'` example that writes a 101 handshake and echoes the socket. They also cover HTTP/2's Extended CONNECT (`enableConnectProtocol`) for tunnelling protocols like WebSockets. None of these is a full built-in WebSocket server API.
Sources: http.md:4229-4236, http.md:706-808, http2.md:3729-3763

## na-25
Answer: NOT DOCUMENTED. No default request body size limit is documented. The related limits are `maxHeaderSize` (16 KiB for headers) and `requestTimeout` (300000 ms to receive the whole request). The documents also mention using `Content-Length` to limit response body size.
Sources: http.md:3553-3556, http.md:1828-1849, http.md:395-435