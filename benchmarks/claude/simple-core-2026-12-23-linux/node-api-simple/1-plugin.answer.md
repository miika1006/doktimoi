## na-01
Answer: By default, up to 10 listeners can be registered for a single event. This is not a hard cap. More listeners can still be added, but Node prints a "possible EventEmitter memory leak" warning to stderr (MaxListenersExceededWarning). You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. If both are set, `setMaxListeners` takes precedence. Setting `defaultMaxListeners` to a value that is not a positive number throws a `RangeError`.
Sources: events.md:1150-1172; process.md:631-641

## na-02
Answer: 511 (not 512). The actual queue length is decided by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:416-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1. A value that does not fit in a 32-bit signed integer also triggers a `TimeoutOverflowWarning`.
Sources: timers.md:234-245; process.md:687-693

## na-04
Answer: 5000 ms (5 seconds), set by `server.keepAliveTimeout` or the `keepAliveTimeout` option of `createServer`. The timer starts after the last response has been written. If new data arrives before it fires, the regular inactivity timeout (`server.timeout`) is reset.
Sources: http.md:1913-1925; http.md:3546-3555

## na-05
Answer: The default is 16 KiB. You can change it with the `--max-http-header-size` CLI option, or per server or request with the `maxHeaderSize` option. It did change: v13.13.0 raised the default from 8 KiB to 16 KiB. Earlier, v11.4.0 and v10.15.0 set the `http_parser` maximum to 8 KiB.
Sources: cli.md:1594-1606; http.md:3749-3764; errors.md:3287-3304

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You may specify only one of `cost` and `N`.
Sources: crypto.md:5155-5164; crypto.md:5239-5248

## na-07
Answer: Exit code 9 (Invalid Argument). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4348-4356

## na-08
Answer: The default `highWaterMark` is 65536 (64 KiB). Object mode differs: its default is 16. You can read or change the defaults with `stream.getDefaultHighWaterMark` and `stream.setDefaultHighWaterMark`.
Sources: stream.md:3456-3481

## na-09
Answer: The default is round-robin (`SCHED_RR`): the primary process accepts connections and distributes them across workers, with some built-in logic to avoid overloading a worker. It is not the same on every OS. Windows is the exception and does not use round-robin by default. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles without a large performance hit. The policy is effectively frozen once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
Sources: cluster.md:90-105; cluster.md:879-892

## na-10
Answer: Only when `strict` is `true`. In that case it throws `ERR_PARSE_ARGS_UNKNOWN_OPTION` for any argument not configured in `options`. The excerpt I read did not show the default value of `strict`.
Sources: errors.md:2418-2429

## na-11
Answer: `'ax'` works like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading and appending.
Sources: fs.md:8281-8300

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2262

## na-13
Answer: `dns.resolveCaa(hostname, callback)`. It resolves CAA records, which are certification authority authorization records.
Sources: dns.md:611-615

## na-14
Answer: Port 21.
Sources: url.md:391-410

## na-15
Answer: `'iso-8859-2'`.
Sources: util.md:1990-1991

## na-16
Answer: The pool is used when the requested size is below half of `Buffer.poolSize`, which is 4 KiB with the default pool. The pages disagree on the edge case: one passage says "less than `Buffer.poolSize >>> 1`", while others say "less than or equal to half". `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc` and `Buffer.allocUnsafeSlow` never use the pool.
Sources: buffer.md:826-838; buffer.md:867-872; buffer.md:1496-1505; buffer.md:5477-5483

## na-17
Answer: `--max-old-space-size` wins. If it is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1177-1184

## na-18
Answer: It creates a race condition: another process may change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if the file does not exist. For example, open with the `'wx'` flag and check for `EEXIST`.
Sources: fs.md:2754-2816

## na-19
Answer: The default is `os.availableParallelism() - 1`, which you can change with `--test-concurrency`. If isolation is turned off (`--experimental-test-isolation=none`), that flag is ignored and concurrency is 1. The default isolation mode is `'process'`.
Sources: cli.md:2274-2286; cli.md:1129-1141

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`. This holds even though Windows usually treats file names case-insensitively.
Sources: path.md:91-109

## na-21
Answer: NOT DOCUMENTED. The documentation does not mention GraphQL or MongoDB at all.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documentation does not mention Kubernetes or PostgreSQL at all.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The documentation describes `server.maxConnections` as an integer without stating a default. When the limit is reached, Node closes the connection, or in cluster mode routes it to another worker unless `dropMaxConnection` is true. Since v21.0.0, a value of 0 drops all connections; before that, 0 was treated as Infinity.
Sources: net.md:601-631; net.md:299-309

## na-24
Answer: NOT DOCUMENTED. The documentation only describes `WebSocket` as a browser-compatible client: a global (stable since v22.4.0, can be disabled with `--no-experimental-websocket`) and in http.md. It describes no built-in WebSocket server.
Sources: globals.md:1150-1168; http.md:4229-4236

## na-25
Answer: NOT DOCUMENTED. The documentation states no default limit on request body size. The related limits it does give are header size (16 KiB), `maxHeadersCount` (2000) and `maxRequestsPerSocket` (0, meaning no limit). The `'checkContinue'` event lets a server decide whether the client should send the body.
Sources: http.md:1818-1826; http.md:1876-1891; http.md:1424-1440; http.md:3749-3764