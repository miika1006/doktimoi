All 25 questions are answered below. Five of them aren't covered by the docs: na-21, na-22, na-23, na-24 and na-25.

## na-01
Answer: By default an `EventEmitter` prints a warning once more than 10 listeners are added for one event. It is not a hard cap: more listeners can still be added, and Node writes a "possible EventEmitter memory leak" warning (`MaxListenersExceededWarning`) to stderr. You can change the limit per emitter with `emitter.setMaxListeners(n)`; setting it to `Infinity` or `0` means unlimited. `events.defaultMaxListeners` changes the default for all emitters.
Sources: events.md:1009-1024; events.md:1168-1201

## na-02
Answer: The default backlog is 511 (not 512). The real queue length is decided by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:416-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are cut down to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds). That is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket. If new data arrives first, the regular inactivity timeout (`server.timeout`) is reset. You can also set it with the `keepAliveTimeout` option of `http.createServer`.
Sources: http.md:1913-1925; http.md:3546-3552

## na-05
Answer: The default is 16 KiB. It changed in v13.13.0, from 8 KiB to 16 KiB. You can configure it with `--max-http-header-size`, or override it per server or request with the `maxHeaderSize` option.
Sources: cli.md:1594-1606; http.md:3749-3764

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. Only one of `cost` and `N` may be given.
Sources: crypto.md:5155-5164

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default highWaterMark is 65536 bytes (64 KiB). Object mode is different: there the default is 16. You can change the defaults with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3456-3481

## na-09
Answer: By default the cluster module uses round-robin (`SCHED_RR`): the primary process accepts connections and hands them to the workers in turn, with some built-in logic to avoid overloading a worker. It is not the same on every OS. Windows is the exception, and it will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. The setting is effectively frozen once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
Sources: cluster.md:90-105; cluster.md:879-892

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. It also throws when a value doesn't match the configured `type`. With `strict: false` it does not throw.
Sources: util.md:1509-1516; errors.md:2418-2427

## na-11
Answer: `'ax'`: like `'a'` (append), but it fails if the path exists. `'ax+'` is the same but also opens for reading.
Sources: fs.md:8281-8294

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2258

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve CAA records.
Sources: dns.md:611-615; dns.md:1293-1307

## na-14
Answer: Port 21.
Sources: url.md:389-399

## na-15
Answer: `'iso-8859-2'`. This is listed among the encodings supported by default with full ICU data.
Sources: util.md:1990-1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the shared pool only when `size` is less than `Buffer.poolSize >>> 1`, which is half the pool size rounded down. The pool size defaults to 8192 bytes, and you can change it. `Buffer.allocUnsafeSlow()` never uses the pool.
Sources: buffer.md:826-830; buffer.md:1496-1505; buffer.md:5477-5483

## na-17
Answer: `--max-old-space-size` wins. If it is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1180-1182

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it doesn't exist.
Sources: fs.md:2754-2758

## na-19
Answer: By default the test runner CLI runs `os.availableParallelism() - 1` test files at once. Yes, it changes: if `--experimental-test-isolation` is `'none'`, `--test-concurrency` is ignored and concurrency is 1. The default isolation mode is `'process'`.
Sources: cli.md:2274-2286; cli.md:1129-1141

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`. This holds even though Windows itself usually treats file names as case-insensitive.
Sources: path.md:91-109

## na-21
Answer: NOT DOCUMENTED. The search found no mention of GraphQL or MongoDB anywhere in the docs.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The search found no mention of Kubernetes or PostgreSQL anywhere in the docs.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs give no default for `server.maxConnections`. They say that when the limit is reached, a non-cluster process closes the connection and cluster mode routes it to another worker (or closes it if `dropMaxConnection` is set). Since v21.0.0, setting it to `0` drops all incoming connections; before that, `0` meant `Infinity`.
Sources: net.md:601-621; net.md:623-631

## na-24
Answer: NOT DOCUMENTED. The docs only describe a browser-compatible `WebSocket` client: a stable global (it can be disabled with `--no-experimental-websocket`), also exposed in `http`. There is no WebSocket server API.
Sources: globals.md:1150-1168; http.md:4230-4237; cli.md:1718-1724

## na-25
Answer: NOT DOCUMENTED. The docs give no default request body size limit for `http.createServer`. The only limits they mention are header limits (`maxHeaderSize`, 16 KiB by default), plus a note that `Content-Length` can be set to limit a response body's size.
Sources: http.md:426-435; http.md:3546-3555; http.md:3749-3764