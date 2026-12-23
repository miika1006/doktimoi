## na-01
Answer: The default is 10 listeners per event. It is not a hard cap. Node still adds more listeners, but it prints a "possible EventEmitter memory leak" warning to stderr (a `MaxListenersExceededWarning`). You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. If that value is not a positive number, a `RangeError` is thrown.
Sources: events.md:1150-1172, events.md:1194-1201

## na-02
Answer: 511 (not 512). This applies to all `listen()` methods. The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:416-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are cut down to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: 5000 ms (5 seconds) by default. This is `keepAliveTimeout`: how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:3546-3555, https.md:225-233

## na-05
Answer: 16 KiB. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB. You can change it with `--max-http-header-size`, or per server or request with the `maxHeaderSize` option.
Sources: cli.md:1594-1606, http.md:3749-3764

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You can give `cost` or `N`, but not both.
Sources: crypto.md:5155-5164, crypto.md:5239-5248

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4348-4356

## na-08
Answer: 65536 bytes (64 KiB). Object mode is different: the default there is 16 (objects). You can read or change the defaults with `stream.getDefaultHighWaterMark()` and `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3456-3481

## na-09
Answer: By default it uses round-robin (`SCHED_RR`): the primary process listens on the port, accepts new connections and spreads them across the workers, avoiding overloading any one worker. It is not the same everywhere: round-robin is the default on every OS except Windows. The other policy, `SCHED_NONE`, leaves distribution to the operating system. The setting is global and is effectively frozen once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
Sources: cluster.md:90-105, cluster.md:879-892

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that case `parseArgs` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION` for any argument not configured in `options`. With `strict: false` it does not throw. The same flag also controls errors for values that don't match the configured `type`.
Sources: util.md:1503-1522, errors.md:2418-2429

## na-11
Answer: `'ax'` works like `'a'` (append, creating the file if needed) but fails if the path exists. `'ax+'` is the read-and-append version.
Sources: fs.md:8281-8300

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2262

## na-13
Answer: `dns.resolveCaa()` (or `dnsPromises.resolveCaa()`). This is the same as `resolve` with rrtype `'CAA'`.
Sources: dns.md:432-437, dns.md:1194-1199

## na-14
Answer: Port 21. If you set the port to the scheme's default, `url.port` becomes `''`.
Sources: url.md:370-410

## na-15
Answer: `'iso-8859-2'`. `latin2` is one of its aliases (this table is for builds with full ICU data).
Sources: util.md:1990-1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the shared pool only for small sizes, below `Buffer.poolSize >>> 1` (half the pool, which is 4 KiB with the default). The pool size defaults to 8192 bytes and can be changed. One part of the docs says "less than half" and another says "less than or equal to half". `Buffer.alloc()` and `Buffer.allocUnsafeSlow()` never use the pool.
Sources: buffer.md:826-838, buffer.md:867-872, buffer.md:1496-1505, buffer.md:5477-5483

## na-17
Answer: The command-line `--max-old-space-size` wins. It overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1177-1184

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open. Instead, open, read or write the file directly and handle the error if the file doesn't exist (for example, `EEXIST` with the `'wx'` flag).
Sources: fs.md:2754-2816

## na-19
Answer: The default is `os.availableParallelism() - 1` test files at once (set with `--test-concurrency`). Yes, it changes: with `--experimental-test-isolation=none`, concurrency is 1 and the flag is ignored. The default isolation mode is `'process'`.
Sources: cli.md:2274-2286, cli.md:1129-1141

## na-20
Answer: No. `basename` matches the suffix case-sensitively, even though Windows usually treats file names case-insensitively. For example, `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:91-109

## na-21
Answer: NOT DOCUMENTED. The documentation does not mention GraphQL or MongoDB anywhere.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documentation does not mention Kubernetes or PostgreSQL anywhere.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs say what happens when the `server.maxConnections` threshold is reached: outside cluster mode the connection is closed; in cluster mode it is routed to another worker unless `dropMaxConnection` is true. Since v21.0.0, setting it to 0 drops all connections (before that, 0 meant Infinity). No default value is given.
Sources: net.md:601-631, net.md:299-309

## na-24
Answer: NOT DOCUMENTED. Node provides a browser-compatible `WebSocket` client (added in v22.5.0). The only server-side material is an `'upgrade'` event example that writes a 101 handshake by hand and echoes the socket back; there is no guide to a built-in WebSocket server.
Sources: http.md:4229-4236, http.md:725-808

## na-25
Answer: NOT DOCUMENTED. The `createServer` docs list limits for headers (`maxHeaderSize`, 16 KiB by default) and timeouts, but give no default limit on request body size.
Sources: http.md:3546-3555, http.md:3749-3764, http.md:426-435