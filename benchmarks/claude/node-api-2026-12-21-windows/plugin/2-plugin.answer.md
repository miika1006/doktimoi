Searches are finished. The docs answer 19 of the 25 questions; the other 6 are marked not documented.

## na-01
Answer: By default 10 listeners per event. It is not a hard cap: the emitter still lets you add more listeners but prints a trace warning to stderr about a "possible EventEmitter memory leak" (a `MaxListenersExceededWarning`). You can change the limit for one emitter with `emitter.setMaxListeners(n)`, which takes precedence. You can change it for all emitters with `events.defaultMaxListeners`, which also affects emitters created earlier. A value that is not a positive number throws a `RangeError`.
Sources: events.md:1150-1201

## na-02
Answer: 511 (not 512). The actual queue length is decided by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:415-424

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: 5000 ms (5 seconds) of inactivity after the last response is written, then the socket is destroyed. You can change it with the `keepAliveTimeout` option or `server.keepAliveTimeout`.
Sources: http.md:3548-3552; https.md:231-233

## na-05
Answer: 16 KiB (16384 bytes). You can change it with the `--max-http-header-size` CLI option, or per server or client request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764; cli.md:1594-1606; http.md:3803-3861

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one, and the default is 16384. Only one of `cost` and `N` may be given. It must also fit `maxmem`: it is an error when roughly `128 * N * r > maxmem`, and `maxmem` defaults to 32 * 1024 * 1024.
Sources: crypto.md:5155-5180

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: 65536 bytes (64 KiB). Object mode differs: its default is 16 (objects). You can change the defaults with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3464-3481; stream.md:3597-3600

## na-09
Answer: By default it uses round-robin (`SCHED_RR`) on every OS except Windows. Windows leaves distribution to the OS (`SCHED_NONE`) until libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and then an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1494-1512; errors.md:2418-2429

## na-11
Answer: `'ax'` (like `'a'` but fails if the path exists). `'ax+'` does the same with reading and appending. The exclusive flag may not work on network file systems.
Sources: fs.md:8281-8297; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200`.
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API.
Sources: dns.md:592-615; dns.md:1293-1307

## na-14
Answer: 21 (when the URL's port is empty).
Sources: url.md:388-398

## na-15
Answer: `'iso-8859-2'` (in the list of encodings supported with full ICU data).
Sources: util.md:1986-1991

## na-16
Answer: Only when the requested size is less than `Buffer.poolSize >>> 1`, that is, half the pool size rounded down. `Buffer.alloc()` never uses the pool. `Buffer.poolSize` defaults to 8192 bytes and can be changed.
Sources: buffer.md:826-838; buffer.md:1496-1505

## na-17
Answer: `--max-old-space-size` wins: if it is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options such as `--max-old-space-size` are not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1175-1183; worker_threads.md:1145-1152

## na-18
Answer: It creates a race condition, because other processes may change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated, and its callback is unlike other Node callbacks (one boolean argument and no `err`).
Sources: fs.md:2728-2782

## na-19
Answer: By default it runs `os.availableParallelism() - 1` files at once, set by `--test-concurrency`. Yes, it changes: with `--experimental-test-isolation=none` the flag is ignored and concurrency is one. The files are then imported into the runner process, and the top-level tests run with a concurrency of one.
Sources: cli.md:2274-2286; test.md:447-467

## na-20
Answer: No. `basename` matches the suffix case-sensitively even on Windows: `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:69-109

## na-21
Answer: NOT DOCUMENTED. Neither GraphQL nor MongoDB appears anywhere in the documents.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Neither Kubernetes nor PostgreSQL appears anywhere in the documents.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs give no default value. They say what happens when the limit is reached: outside cluster mode the connection is closed; in cluster mode it is routed to another worker unless `dropMaxConnection` is true. Since v21.0.0, setting 0 drops all connections; before that, 0 meant Infinity.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The docs only list a browser-compatible `WebSocket` client (added in v22.5.0). They also show a server handling the HTTP `'upgrade'` event, writing a raw 101 handshake and echoing the socket, and the HTTP/2 extended CONNECT protocol (`enableConnectProtocol`) that can carry WebSockets. They do not document a WebSocket server API.
Sources: http.md:4229-4236; http.md:706-808; http2.md:3729-3763

## na-25
Answer: NOT DOCUMENTED. The docs give no default limit on request body size. They document only related limits, such as `maxHeadersCount` (2000), header size (16 KiB) and `maxRequestsPerSocket` (0, no limit).
Sources: http.md:1818-1826; http.md:1876-1891; http.md:3749-3764