## na-01
Answer: By default an event can have at most 10 listeners. This is not a hard cap. Node still lets you add more listeners, but it prints a "possible EventEmitter memory leak" trace warning to stderr (a `MaxListenersExceededWarning`). You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for every emitter with `events.defaultMaxListeners`. A value that is not a positive number throws a `RangeError`. `setMaxListeners(n)` takes precedence over `defaultMaxListeners`.
Sources: events.md:1150-1201

## na-02
Answer: The `backlog` default is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:416-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response before it destroys the socket. If new data arrives first, the regular inactivity timeout (`server.timeout`) is reset.
Sources: http.md:1913-1925; http.md:3546-3555

## na-05
Answer: The default is 16 KiB. It changed in v13.13.0, when the default rose from 8 KiB to 16 KiB. You can set it with `--max-http-header-size`, or per server or request with the `maxHeaderSize` option. Separately, the default `maxHeadersCount` is 2000 headers.
Sources: cli.md:1594-1606; http.md:3749-3764; http.md:1818-1826

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. Only one of `cost` and `N` may be given.
Sources: crypto.md:5155-5164; crypto.md:5239-5248

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4357-4358

## na-08
Answer: The default `highWaterMark` is 65536 (64 KiB). In object mode it is 16, and it counts objects rather than bytes. You can change these defaults with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3456-3481; stream.md:342-354

## na-09
Answer: The default is round-robin (`SCHED_RR`): the primary process accepts connections and spreads them across the workers. It is not the same on every OS. Windows is the exception, where distribution is left to the operating system (`SCHED_NONE`). The docs say Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently.
Sources: cluster.md:90-105; cluster.md:879-892

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Set `strict: false` to avoid this. Note that `allowPositionals` defaults to `false` when `strict` is `true`.
Sources: util.md:1509-1516; errors.md:2418-2429

## na-11
Answer: `'ax'`, which is like `'a'` (append) but fails if the path exists. `'ax+'` does the same for read-and-append.
Sources: fs.md:8281-8293

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2262

## na-13
Answer: `dns.resolveCaa()` (also available as `resolver.resolveCaa()` and in the promises API).
Sources: dns.md:119-130; dns.md:992-1002

## na-14
Answer: Port 21.
Sources: url.md:389-399

## na-15
Answer: `'iso-8859-2'`.
Sources: util.md:1990-1991

## na-16
Answer: `Buffer.allocUnsafe()` takes memory from the shared pool only when `size` is less than `Buffer.poolSize >>> 1`, which is half the pool size (4 KiB with the default). The default `Buffer.poolSize` is 8192 bytes, and you can change it. The docs word the threshold inconsistently: some passages say "less than half" and others "less than or equal to half". `Buffer.alloc()` and `allocUnsafeSlow()` never use the pool.
Sources: buffer.md:826-838; buffer.md:1496-1505; buffer.md:867-872; buffer.md:5477-5483

## na-17
Answer: `--max-old-space-size` wins. If the command-line flag is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1177-1184

## na-18
Answer: It creates a race condition, because another process can change the file between the two calls. Open, read or write the file directly instead, and handle the error if it does not exist.
Sources: fs.md:2754-2758

## na-19
Answer: By default the test runner runs `os.availableParallelism() - 1` files at once (`--test-concurrency`). Yes, it changes: if `--experimental-test-isolation` is set to `'none'`, the concurrency flag is ignored and concurrency is one. The default isolation mode is `'process'`.
Sources: cli.md:2274-2286; cli.md:1129-1141

## na-20
Answer: No. `basename` compares the suffix case-sensitively, even on Windows. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. Neither GraphQL nor MongoDB is mentioned anywhere in the documents.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Neither Kubernetes nor PostgreSQL is mentioned anywhere in the documents.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs give the type (integer) and the behaviour when the threshold is reached: outside cluster mode the connection is closed; in cluster mode it is routed to another worker unless `dropMaxConnection` is true. Since v21.0.0 a value of `0` drops all connections; before that it meant `Infinity`. No default value is stated.
Sources: net.md:601-631; net.md:299-309

## na-24
Answer: NOT DOCUMENTED. The docs only describe `WebSocket` as "a browser-compatible implementation" (added v22.5.0) and say nothing about building a WebSocket server.
Sources: http.md:4229-4236

## na-25
Answer: NOT DOCUMENTED. The docs give no default request body size limit for `http.createServer`. They only document header limits (`maxHeaderSize` 16 KiB, `maxHeadersCount` 2000) and limiting a response body through `Content-Length`.
Sources: http.md:426-435; http.md:3546-3555; http.md:3749-3764