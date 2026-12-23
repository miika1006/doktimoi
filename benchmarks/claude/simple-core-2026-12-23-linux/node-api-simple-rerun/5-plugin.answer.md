## na-01
Answer: The default is 10 listeners per event (`events.defaultMaxListeners`). It is not a hard cap. Node still lets you add more listeners, but it prints a "possible EventEmitter memory leak" warning to stderr (`MaxListenersExceededWarning`). You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters by setting `events.defaultMaxListeners`. If that value is not a positive number, a `RangeError` is thrown.
Sources: events.md:1150-1172, events.md:1194-1201

## na-02
Answer: The default `backlog` is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:416-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response before it destroys the socket. If new data arrives first, the regular inactivity timeout (`server.timeout`) is reset.
Sources: http.md:1913-1925, http.md:3546-3555

## na-05
Answer: The default is 16 KiB (`http.maxHeaderSize`). You can change it with `--max-http-header-size`, or per server or request with the `maxHeaderSize` option. It did change: v13.13.0 raised the default from 8 KiB to 16 KiB. Before that, v11.4.0/v10.15.0 had set the `http_parser` maximum to 8 KiB.
Sources: http.md:3749-3764, cli.md:1594-1606, errors.md:3287-3304

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You may specify only one of `cost` and `N`.
Sources: crypto.md:5155-5164

## na-07
Answer: Exit code 9 (Invalid Argument). It means an unknown option was specified, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default highWaterMark is 65536 bytes (64 KiB). Object mode does differ: its default is 16. You can change the defaults with `stream.setDefaultHighWaterMark(objectMode, value)`.
Sources: stream.md:3456-3481

## na-09
Answer: By default the cluster module uses round-robin (`SCHED_RR`): the primary process accepts connections and spreads them across the workers. It is not the same on every OS: Windows is the exception. Windows will move to `SCHED_RR` once libuv can distribute IOCP handles efficiently. The other policy is `SCHED_NONE`, which leaves distribution to the OS. The policy is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:879-892, cluster.md:90-105

## na-10
Answer: Only when `strict` is `true`. In that case `util.parseArgs()` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION` for any argument not configured in `options`.
Sources: errors.md:2418-2429, util.md:1503-1510

## na-11
Answer: `'ax'`: like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading and appending.
Sources: fs.md:8281-8300

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2254-2262

## na-13
Answer: `dns.resolveCaa()` (also available as `resolver.resolveCaa()`).
Sources: dns.md:119-130, dns.md:1639-1649

## na-14
Answer: 21.
Sources: url.md:391-398

## na-15
Answer: `'iso-8859-2'`.
Sources: util.md:1990-1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the shared pool only for small sizes, around half of `Buffer.poolSize`. The documents disagree on the boundary: one passage says "less than `Buffer.poolSize >>> 1`" and another says "less than or equal to half". `Buffer.poolSize` defaults to 8192 bytes, so the cutoff is about 4 KiB. The value can be changed. `Buffer.allocUnsafeSlow()` never uses the pool.
Sources: buffer.md:826-830, buffer.md:867-872, buffer.md:1496-1505, buffer.md:5477-5483

## na-17
Answer: `--max-old-space-size` wins. If it is set on the command line, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1177-1182

## na-18
Answer: It creates a race condition: another process may change the file between the check and the open, read or write call. Instead, open, read or write the file directly and handle the error if it does not exist.
Sources: fs.md:2754-2770

## na-19
Answer: The test runner CLI (`--test-concurrency`) runs `os.availableParallelism() - 1` files at once by default. If isolation is `'none'`, the flag is ignored and concurrency is 1. Note that the programmatic `run()` option `concurrency` defaults to `false` (one file at a time).
Sources: cli.md:2274-2286, test.md:1271-1298

## na-20
Answer: No. `basename` matches the suffix case-sensitively, even on Windows: `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:91-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The `server.maxConnections` section gives no default. It says that reaching the threshold closes the connection outside cluster mode, and in cluster mode routes it to another worker unless `dropMaxConnection` is set. Since v21.0.0, a value of 0 drops all connections; before that, 0 meant Infinity.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The documents only describe `WebSocket` as a browser-compatible implementation (a global, stable since v22.4.0, which `--no-experimental-websocket` turns off). They do not describe a built-in WebSocket server.
Sources: globals.md:1150-1168, http.md:4229-4236

## na-25
Answer: NOT DOCUMENTED. The documents give no default request body size limit for `http.createServer`. The related limits they list are the header size (16 KiB) and the `Content-Length` handling of response bodies.
Sources: http.md:426-435, http.md:3546-3555