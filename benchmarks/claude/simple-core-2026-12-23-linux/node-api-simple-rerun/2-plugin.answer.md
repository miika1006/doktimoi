## na-01
Answer: The default is 10 listeners for any single event. It is not a hard cap. Node still lets you add more listeners, but it prints a "possible EventEmitter memory leak" warning (`MaxListenersExceededWarning`) to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. A per-emitter `setMaxListeners` takes precedence over the global default. If the value is not a positive number, a `RangeError` is thrown.
Sources: events.md:1150-1172, events.md:1194-1201, process.md:631-641

## na-02
Answer: 511 (not 512). The OS sets the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:416-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: 5000 ms (5 seconds), set by `server.keepAliveTimeout` or the `keepAliveTimeout` option of `createServer`. This is the time of inactivity after the last response is written before the socket is destroyed. If new data arrives before then, the regular `server.timeout` restarts.
Sources: http.md:1913-1925, http.md:3546-3555

## na-05
Answer: 16 KiB. It changed in v13.13.0, when the default rose from 8 KiB to 16 KiB. You can change it with `--max-http-header-size`, or per server or request with the `maxHeaderSize` option. `http.maxHeaderSize` reads the current value.
Sources: cli.md:1594-1606, http.md:3749-3764

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You may specify only one of `cost` and `N`.
Sources: crypto.md:5155-5164, crypto.md:5239-5248

## na-07
Answer: Exit code 9 (Invalid Argument). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4348-4356

## na-08
Answer: The default is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects. You can change the defaults with `stream.setDefaultHighWaterMark(objectMode, value)`.
Sources: stream.md:3456-3481

## na-09
Answer: By default, cluster uses round-robin (`SCHED_RR`): the primary process accepts connections and spreads them across the workers. This is the default on every OS except Windows. Windows leaves distribution to the operating system (`SCHED_NONE`) until libuv can distribute IOCP handles efficiently. The policy is frozen once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
Sources: cluster.md:879-892, cluster.md:90-105

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` no error is thrown.
Sources: util.md:1509-1516, errors.md:2418-2429

## na-11
Answer: `'ax'` works like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading and appending.
Sources: fs.md:8281-8300

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200`. On Windows, only `S_IRUSR` and `S_IWUSR` are available.
Sources: fs.md:2254-2262, fs.md:7949-7960

## na-13
Answer: `dns.resolveCaa()` returns them (`dnsPromises.resolveCaa()` in the promises API). It is the shorthand for `resolve()` with `rrtype` `'CAA'`.
Sources: dns.md:432-437, dns.md:1194-1199

## na-14
Answer: Port 21.
Sources: url.md:391-410

## na-15
Answer: `'iso-8859-2'`.
Sources: util.md:1990-1991

## na-16
Answer: `Buffer.allocUnsafe` uses the shared pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). Other passages say "less than or equal to half". `Buffer.poolSize` defaults to 8192 bytes and can be changed. `allocUnsafeSlow` and `Buffer.alloc` never use the pool.
Sources: buffer.md:826-838, buffer.md:1496-1505, buffer.md:5477-5483

## na-17
Answer: `--max-old-space-size` wins. If it is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1177-1184

## na-18
Answer: It creates a race condition, because another process may change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it does not exist.
Sources: fs.md:2754-2770

## na-19
Answer: By default, up to `os.availableParallelism() - 1` files run at once (`--test-concurrency`). If `--experimental-test-isolation` is set to `'none'`, the concurrency flag is ignored and concurrency is 1. The default isolation mode is `'process'`.
Sources: cli.md:2274-2286, cli.md:1129-1141

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:91-109

## na-21
Answer: NOT DOCUMENTED. The documents never mention GraphQL or MongoDB.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents never mention Kubernetes or PostgreSQL.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The documents give the type ({integer}) and say what happens when the threshold is reached (the connection is closed, or routed to another worker in cluster mode). Since v21.0.0, setting it to 0 drops all connections; before that, 0 meant Infinity. No default value is stated.
Sources: net.md:601-622

## na-24
Answer: NOT DOCUMENTED. The documents describe only a browser-compatible `WebSocket` implementation: a stable global since v22.4.0 (disable it with `--no-experimental-websocket`) and also listed in the http docs. They do not describe a WebSocket server.
Sources: globals.md:1150-1168, http.md:4229-4236, cli.md:1718-1724

## na-25
Answer: NOT DOCUMENTED. The documents give header limits for `createServer` (`maxHeaderSize` defaults to 16 KiB, `maxHeadersCount` to 2000) but no default limit on request body size.
Sources: http.md:3546-3555, http.md:1818-1826, http.md:426-435