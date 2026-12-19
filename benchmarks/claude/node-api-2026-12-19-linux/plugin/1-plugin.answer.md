## na-01
Answer: By default you can register 10 listeners for a single event. That is not a hard cap. The EventEmitter still accepts more listeners, but it prints a trace warning to stderr about a "possible EventEmitter memory leak". The warning's name is `MaxListenersExceededWarning`. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. A non-positive value throws a `RangeError`, and `setMaxListeners` takes precedence over the global default. Running with `--trace-warnings` shows the stack trace.
Sources: events.md:1156-1201; process.md:685-687

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: A delay larger than 2147483647 or less than 1 is set to 1. Non-integer delays are cut down to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: The default `keepAliveTimeout` is 5000 ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:3548-3552; https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can set it with `--max-http-header-size`, or per server or request with the `maxHeaderSize` option. It did change: v13.13.0 raised the default from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606; http.md:3749-3764; http.md:3553-3556

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384, and you can give only one of `cost` or `N`.
Sources: crypto.md:5242-5247 (the same text for crypto.scrypt is at crypto.md:5159-5160)

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default highWaterMark is 65536 bytes (64 KiB). Object mode is different: the default there is 16 objects. You can change the defaults with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3464-3468; stream.md:3478-3481

## na-09
Answer: The default is round-robin (`cluster.SCHED_RR`) on every OS except Windows, where the OS handles it. Windows will switch to round-robin once libuv can distribute IOCP handles without a large performance hit. You can change it with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an undeclared argument throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. So does an argument that doesn't match its configured type. With `strict: false` it does not throw.
Sources: util.md:1509-1515; errors.md:2426-2427

## na-11
Answer: `'ax'` appends but fails if the path exists. `'ax+'` does the same for reading and appending. The `x` flag is `O_EXCL`; on POSIX it also fails on a symlink, and it might not work on network file systems.
Sources: fs.md:8286-8297; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200`.
Sources: fs.md:2254-2260

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API.
Sources: dns.md:606-615; dns.md:1301-1307

## na-14
Answer: 21.
Sources: url.md:388-398

## na-15
Answer: `'iso-8859-2'`. The table lists it under encodings supported by default with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: The pool is used only by `Buffer.allocUnsafe()`, `Buffer.from(array)`, `Buffer.from(string)` and `Buffer.concat()`, when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). A nearby passage says "less than or equal to half". `Buffer.alloc()` never uses the pool. `Buffer.poolSize` defaults to 8192 bytes and can be changed.
Sources: buffer.md:826-838; buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins: when it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that you cannot pass `--max-old-space-size` through the Worker's `execArgv`.
Sources: worker_threads.md:1180-1182; worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because another process may change the file between the check and the open, read or write. Open, read or write the file directly and handle the error if it doesn't exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback takes only a boolean, unlike other Node.js callbacks.
Sources: fs.md:2728; fs.md:2745-2758

## na-19
Answer: The CLI runs `os.availableParallelism() - 1` test files at once by default (`--test-concurrency`). If `--experimental-test-isolation` is `'none'`, that flag is ignored and concurrency is 1. In the programmatic `run()` API, `concurrency` defaults to `false`, meaning one file at a time.
Sources: cli.md:2283-2286; test.md:1271-1279

## na-20
Answer: No. `basename` compares the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. The documents never mention GraphQL or MongoDB.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents never mention Kubernetes or PostgreSQL.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The documents describe `server.maxConnections` as an integer threshold but give no default. When the limit is reached, Node closes connections, or in cluster mode routes them to another worker unless `dropMaxConnection` is true.
Sources: net.md:612-621; net.md:629-631; net.md:307-317

## na-24
Answer: NOT DOCUMENTED. There is no built-in WebSocket server API. The docs list a browser-compatible `WebSocket` (client) global. They also show a server answering the `'upgrade'` event by writing a "101 Web Socket Protocol Handshake" response on the raw socket, but only as an echo demo, not as a full WebSocket implementation.
Sources: http.md:4229-4236; http.md:712-767

## na-25
Answer: NOT DOCUMENTED. The documents give no default body size limit for http.createServer. They only document header limits (`maxHeaderSize`, default 16 KiB) and say to set `Content-Length` to limit the response body size.
Sources: http.md:3553-3556; http.md:401-435