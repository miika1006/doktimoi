## na-01
Answer: The default is 10 listeners per event. It is not a hard cap. Node still lets you add more listeners, but it prints a trace warning to stderr saying a "possible EventEmitter memory leak" was detected. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. Changing `events.defaultMaxListeners` also affects emitters created before the change, and `setMaxListeners` takes precedence over it. A value that is not a positive number throws a `RangeError`. Use `--trace-warnings` to see the stack trace for the warning.
Sources: events.md:1150-1196

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:402-426

## na-03
Answer: A delay larger than 2147483647 or less than 1 is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds). This is the time of inactivity, after the last response has been written, before the socket is destroyed.
Sources: http.md:3548-3552; https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with `--max-http-header-size` or with the `maxHeaderSize` option per server or request. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3757-3764; http.md:3553-3556; cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`; you may pass only one of the two) must be a power of two greater than one. The default is 16384.
Sources: crypto.md:5140-5160; crypto.md:5242-5247

## na-07
Answer: Exit code 9, Invalid Argument. It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode streams default to 16 (objects). The default was raised in v22.0.0. You can read or change the defaults with `stream.getDefaultHighWaterMark(objectMode)` and `stream.setDefaultHighWaterMark(objectMode, value)`.
Sources: stream.md:3464-3481; stream.md:3973-3992

## na-09
Answer: The default is round-robin (`cluster.SCHED_RR`) on all operating systems except Windows. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles without a large performance hit. You can set the policy with `cluster.schedulingPolicy` (`SCHED_RR` or `SCHED_NONE`, which leaves it to the OS) or with the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is frozen once the first worker is spawned or `.setupPrimary()` is called.
Sources: cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Strict mode also throws when an argument does not match its configured `type`. With `strict: false` no error is thrown.
Sources: util.md:1509-1515; errors.md:2418-2429

## na-11
Answer: `'ax'` works like `'a'` (append) but fails if the path exists. `'ax+'` is the read-and-append version. The exclusive flag `x` (`O_EXCL`) might not work on network file systems.
Sources: fs.md:8286-8297; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200`.
Sources: fs.md:2254-2260

## na-13
Answer: `dns.resolveCaa(hostname)` (promise version: `dnsPromises.resolveCaa(hostname)`). It resolves an array of CAA records, for example `{critical: 0, iodef: ...}` or `{critical: 128, issue: ...}`.
Sources: dns.md:606-615; dns.md:1293-1307

## na-14
Answer: 21. If you set the port to the scheme's default, `port` becomes an empty string.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'`. This is listed among the encodings supported by default with full ICU data.
Sources: util.md:1986-1992

## na-16
Answer: The pool is used for `Buffer.allocUnsafe()`, `Buffer.from(array)`, `Buffer.from(string)` and `Buffer.concat()` when the size is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). A later passage on the same page says "less than or equal to half". `Buffer.alloc()` never uses the pool. `Buffer.poolSize` defaults to 8192 bytes, and you can change it.
Sources: buffer.md:826-838; buffer.md:1496-1505

## na-17
Answer: `--max-old-space-size` wins. If it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`. Separately, V8 options such as `--max-old-space-size` are not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1175-1185; worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback has an unusual signature: a single boolean and no `err` parameter.
Sources: fs.md:2728-2782

## na-19
Answer: The default is `os.availableParallelism() - 1` test files at once (set with `--test-concurrency`). If `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1.
Sources: cli.md:2274-2286

## na-20
Answer: No. `path.basename` treats the suffix as case-sensitive, even on Windows. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:69-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Kubernetes and PostgreSQL do not appear in the documents. "Deploy" only appears in passing, in Corepack's offline workflow (preparing a deploy image) and in the HTTP server timeout notes.
Sources: corepack.md:90-100; http.md:1828-1849

## na-23
Answer: NOT DOCUMENTED. The documents say that once the connection count reaches `maxConnections`, Node closes new connections (or, in cluster mode, routes them to another worker by default) and emits `'drop'`. Since v21.0.0, setting it to 0 drops all connections; before that, 0 meant Infinity. No default value is stated.
Sources: net.md:299-317; net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The documents describe a browser-compatible `WebSocket` client (added in v22.5.0), the HTTP `'upgrade'` event with an example that writes a raw 101 handshake and echoes the socket, and HTTP/2 Extended CONNECT for tunnelling protocols such as WebSockets. They do not describe a built-in WebSocket server.
Sources: http.md:4229-4236; http.md:706-808; http2.md:3729-3763

## na-25
Answer: NOT DOCUMENTED. The documents give no default maximum request body size. They only cover related limits: headers default to 16 KiB, `server.requestTimeout` defaults to 300000 ms, and `Content-Length` is used to limit body size.
Sources: http.md:3553-3556; http.md:1828-1849; http.md:395-435