## na-01
Answer: By default, a single event can have up to 10 listeners. It is not a hard cap. Node still lets you add more listeners, but it prints a "possible EventEmitter memory leak" trace warning to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. If that value is not a positive number, a `RangeError` is thrown. `setMaxListeners(n)` takes precedence over `defaultMaxListeners`.
Sources: events.md:1150-1195

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:402-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: The default `server.keepAliveTimeout` is 5000 ms (5 seconds). A value of 0 turns the keep-alive timeout off. Changing the value only affects new connections.
Sources: http.md:1913-1933; http.md:3548-3552

## na-05
Answer: The default limit is 16 KiB (16384 bytes). You can change it with `--max-http-header-size` or the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764; http.md:3553-3556; cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You can give only one of `cost` and `N`.
Sources: crypto.md:5242-5247; crypto.md:5159-5160

## na-07
Answer: Exit code 9 (Invalid Argument). It means either an unknown option was given, or an option that requires a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default is 65536 bytes (64 KiB). Object mode differs: its default is 16 (objects).
Sources: stream.md:3464-3468; stream.md:3973-3976

## na-09
Answer: By default it uses round-robin (`SCHED_RR`), but not on every OS. Windows is the exception, where the default leaves distribution to the operating system (`SCHED_NONE`). You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). It is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an undeclared argument throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1494-1512; errors.md:2418-2427

## na-11
Answer: `'ax'` works like `'a'` but fails if the path exists. `'ax+'` is the read-and-append version. The exclusive flag may not work on network file systems.
Sources: fs.md:8286-8297; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200`.
Sources: fs.md:2254-2260

## na-13
Answer: `dns.resolveCaa(hostname, callback)` returns CAA records. The promise version is `dnsPromises.resolveCaa(hostname)`.
Sources: dns.md:592-615; dns.md:1293-1307

## na-14
Answer: Port 21.
Sources: url.md:388-398

## na-15
Answer: `'latin2'` is an alias of `'iso-8859-2'` (this applies with full ICU data).
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the pool only when `size` is less than `Buffer.poolSize >>> 1`, that is, half the pool size rounded down. The pool size defaults to 8192 bytes and can be modified. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838; buffer.md:1496-1505

## na-17
Answer: `--max-old-space-size` wins. If it is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Separately, V8 options like `--max-old-space-size` are not supported in a Worker's `execArgv`.
Sources: worker_threads.md:1148-1152; worker_threads.md:1175-1182

## na-18
Answer: It creates a race condition, because other processes may change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated, and its callback is unusual because it takes only a boolean, with no `err` argument.
Sources: fs.md:2728-2782

## na-19
Answer: For the CLI, the default is `os.availableParallelism() - 1` test files at once (set with `--test-concurrency`). If isolation is `'none'`, this flag is ignored and concurrency is 1. The programmatic `run()` API differs: its `concurrency` defaults to `false`, meaning one file at a time.
Sources: cli.md:2274-2286; test.md:1271-1279

## na-20
Answer: No. `basename` compares the extension case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:69-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB. The only built-in database module is `node:sqlite`, which works with SQLite databases.
Sources: sqlite.md:14-19, 77-84

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL. The only deployment notes are about Corepack's offline workflow, and the only built-in database module is `node:sqlite`.
Sources: corepack.md:90-100; sqlite.md:14-19

## na-23
Answer: NOT DOCUMENTED. The docs give no default for `server.maxConnections`, only the type `{integer}`. They say that since v21.0.0, setting it to 0 drops all incoming connections, where before 0 meant Infinity. They also describe what happens when the threshold is reached, with and without cluster mode.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. The docs describe no built-in WebSocket server. They list a browser-compatible `WebSocket` client in `http`, an HTTP `'upgrade'` example that does a raw handshake and echoes the socket, and HTTP/2 Extended CONNECT (`enableConnectProtocol`) that can bootstrap protocols such as WebSockets.
Sources: http.md:4229-4236; http.md:706-767; http2.md:3729-3763

## na-25
Answer: NOT DOCUMENTED. The docs give no default limit on request body size. Related limits they do give: headers are capped at 16 KiB by default, `server.requestTimeout` is 300000 ms, and `maxRequestsPerSocket` is 0 (no limit).
Sources: http.md:3749-3764; http.md:1828-1849; http.md:1876-1891