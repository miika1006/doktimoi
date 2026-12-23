## na-01
Answer: The default is 10 listeners for any single event. It is not a hard cap. Node still lets you add more listeners, but it prints a trace warning to stderr about a "possible EventEmitter memory leak" (a `MaxListenersExceededWarning`). You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. Setting it to anything other than a positive number throws a `RangeError`.
Sources: events.md:1150-1172, events.md:1194-1201

## na-02
Answer: 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:416-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are cut down to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: 5000 ms (5 seconds) by default. This is `server.keepAliveTimeout`, the time of inactivity after the last response is written before the socket is destroyed. If new data arrives first, the regular inactivity timeout (`server.timeout`) is reset instead.
Sources: http.md:1913-1925, http.md:3546-3552

## na-05
Answer: The default is 16 KiB. Yes, it changed: v13.13.0 raised it from 8 KiB to 16 KiB. You can change it with `--max-http-header-size`, or for a single server or client request with the `maxHeaderSize` option.
Sources: cli.md:1594-1606, http.md:3749-3764, errors.md:3287-3297

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You may give `cost` or `N`, but not both.
Sources: crypto.md:5155-5164

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: 65536 bytes (64 KiB) by default. Object mode differs: its default is 16 (objects). You can change the defaults with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3456-3481

## na-09
Answer: By default the primary process uses round-robin: it listens on the port, accepts connections and hands them to workers in turn, with some logic to avoid overloading a worker. This is not the same on every OS. Round-robin (`SCHED_RR`) is the default everywhere except Windows. Windows will switch to it once libuv can distribute IOCP handles without a large performance cost. The policy is effectively fixed once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
Sources: cluster.md:90-105, cluster.md:879-892

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Set `strict: false` to stop this.
Sources: util.md:1509-1512, errors.md:2418-2427

## na-11
Answer: `'ax'`, which is like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending.
Sources: fs.md:8281-8295

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200`.
Sources: fs.md:2254-2258

## na-13
Answer: `dns.resolveCaa()`, also available as `resolver.resolveCaa()`.
Sources: dns.md:119-130, dns.md:1639-1649

## na-14
Answer: Port 21.
Sources: url.md:391-398

## na-15
Answer: `'iso-8859-2'`. Which encodings are available depends on the Node.js build configuration.
Sources: util.md:1977-1991

## na-16
Answer: The pool is used only when the requested size is less than `Buffer.poolSize >>> 1`, which is half the pool size: 4 KiB with the default. `Buffer.poolSize` defaults to 8192 bytes and can be changed. A different section says "less than or equal to half". `Buffer.allocUnsafeSlow()` never uses the pool.
Sources: buffer.md:826-830, buffer.md:867-872, buffer.md:1496-1505, buffer.md:5477-5483

## na-17
Answer: `--max-old-space-size` wins. If it is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1177-1182

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it does not exist.
Sources: fs.md:2754-2758

## na-19
Answer: By default, `os.availableParallelism() - 1` test files run at the same time (set with `--test-concurrency`). Yes, turning isolation off changes it: with `--experimental-test-isolation=none`, the flag is ignored and concurrency is 1. The default isolation mode is `'process'`.
Sources: cli.md:2274-2286, cli.md:1129-1141

## na-20
Answer: No. `basename` compares the suffix case-sensitively, even on Windows. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:91-106

## na-21
Answer: NOT DOCUMENTED. GraphQL and MongoDB do not appear anywhere in the documents.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Kubernetes and PostgreSQL do not appear anywhere in the documents.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The documents give no default. They say only that it is an integer, and what happens at the limit: the connection is closed, or in cluster mode sent to another worker unless `dropMaxConnection` is set. Since v21.0.0, a value of `0` drops all incoming connections; before that, it meant Infinity.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The documents describe only a browser-compatible `WebSocket` client (a global, stable since v22.4.0, and also listed under http). They do not cover a built-in WebSocket server.
Sources: globals.md:1150-1168, http.md:4229-4236

## na-25
Answer: NOT DOCUMENTED. The documents give no default request body size limit. They document header limits (`maxHeaderSize`, 16 KiB) and note that the `Content-Length` header can be used to limit a response body.
Sources: http.md:3546-3555, http.md:426-435