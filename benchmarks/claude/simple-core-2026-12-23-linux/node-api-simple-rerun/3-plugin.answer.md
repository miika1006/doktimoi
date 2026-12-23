## na-01
Answer: By default, Node prints a warning once you add more than 10 listeners for a single event (`events.defaultMaxListeners` = 10). The warning is a "possible EventEmitter memory leak" `MaxListenersExceededWarning` on stderr. It is not a hard cap: the emitter still accepts more listeners. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, where `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, which must be a positive number or a `RangeError` is thrown.
Sources: events.md:1150-1172, events.md:1009-1024, events.md:1194-1201

## na-02
Answer: If you leave out `backlog`, it defaults to 511 (not 512). The OS decides the real queue length through settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:416-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: 5000 ms (5 seconds) by default (`server.keepAliveTimeout`, or the `keepAliveTimeout` option of `http.createServer`). A value of 0 turns off the keep-alive timeout. Changing the value only affects new connections.
Sources: http.md:1913-1933, http.md:3546-3555, https.md:225-233

## na-05
Answer: The default is 16 KiB (`--max-http-header-size`). It changed in v13.13.0, when the default went from 8 KiB to 16 KiB. You can override it per server with the `maxHeaderSize` option of `http.createServer`.
Sources: cli.md:1595-1607, http.md:3553-3555

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You may specify only one of `cost` and `N`.
Sources: crypto.md:5155-5164, crypto.md:5239-5248

## na-07
Answer: Exit code 9 (Invalid Argument). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4348-4356

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). In object mode it is 16 objects. You can change the default with `stream.setDefaultHighWaterMark(objectMode, value)`.
Sources: stream.md:3456-3481

## na-09
Answer: It is not the same on every OS. Round-robin (`SCHED_RR`) is the default on all platforms except Windows: the primary process accepts connections and hands them to workers in turn, avoiding overloading any one worker. Windows instead leaves distribution to the OS (`SCHED_NONE`). The policy is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:90-105, cluster.md:879-892

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. It also throws when a value does not match the configured `type`. With `strict: false` it does not throw.
Sources: util.md:1509-1512, errors.md:2418-2427

## na-11
Answer: `'ax'`, which is like `'a'` but fails if the path exists. `'ax+'` does the same with reading and appending.
Sources: fs.md:8281-8294

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2254-2262

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve CAA records.
Sources: dns.md:611-615, dns.md:1293-1307

## na-14
Answer: Port 21.
Sources: url.md:391-398

## na-15
Answer: `'iso-8859-2'`.
Sources: util.md:1990-1991

## na-16
Answer: `Buffer.allocUnsafe()` slices from the shared pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, 4 KiB with the default). The documents also word this elsewhere as "less than or equal to half". `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc` and `Buffer.allocUnsafeSlow` never use the pool.
Sources: buffer.md:826-838, buffer.md:867-872, buffer.md:1496-1505, buffer.md:5477-5483

## na-17
Answer: `--max-old-space-size` wins. If it is set on the command line, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1177-1182

## na-18
Answer: It creates a race condition, because another process may change the file between the check and the open. Open, read or write the file directly and handle the error if it does not exist.
Sources: fs.md:2754-2758

## na-19
Answer: By default it runs `os.availableParallelism() - 1` test files at once. If `--experimental-test-isolation` is `'none'`, `--test-concurrency` is ignored and concurrency is 1. The default isolation mode is `'process'`.
Sources: cli.md:2274-2286, cli.md:1129-1141

## na-20
Answer: No. `basename` matches the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:91-106

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB anywhere.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL anywhere.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs give no default for `server.maxConnections`. They say that since v21.0.0, setting it to 0 drops all incoming connections (before, 0 meant Infinity). When the limit is reached, the connection is closed outside cluster mode; in cluster mode it is sent to another worker unless `dropMaxConnection` is `true`.
Sources: net.md:601-621, net.md:623-631

## na-24
Answer: NOT DOCUMENTED. The documents only describe `WebSocket` as a browser-compatible client implementation: a global, stable since v22.4.0 and turned off with `--no-experimental-websocket`, also listed in http added in v22.5.0. Nothing describes creating a WebSocket server.
Sources: globals.md:1150-1168, http.md:4229-4236

## na-25
Answer: NOT DOCUMENTED. The docs give no default limit on request body size. Related defaults they do give are `server.requestTimeout` of 300000 ms for receiving the whole request, a header size limit of 16 KiB, `maxHeadersCount` of 2000, and `maxRequestsPerSocket` of 0 (no limit).
Sources: http.md:1818-1842, http.md:1876-1891, cli.md:1595-1607