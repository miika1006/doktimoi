## na-01
Answer: By default an `EventEmitter` prints a warning once more than 10 listeners are added for a single event. This is not a hard cap. Node still adds the extra listeners and writes a "possible EventEmitter memory leak" trace warning to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, where `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, which must be a positive number or a `RangeError` is thrown. `setMaxListeners` on an instance takes precedence over `defaultMaxListeners`.
Sources: events.md:1015-1024, events.md:1150-1189

## na-02
Answer: The default `backlog` is 511 (not 512). The actual queue length is decided by the OS through settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:409-426

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default `delay` is 1.
Sources: timers.md:234-248

## na-04
Answer: The default `keepAliveTimeout` is 5000 ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response before it destroys the socket.
Sources: http.md:3548-3552, https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with the `--max-http-header-size` CLI option, or override it per server or client request with the `maxHeaderSize` option. Yes, it changed: v13.13.0 raised the default maximum from 8 KiB to 16 KiB.
Sources: http.md:3749-3764, http.md:3553-3556, cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one, and the default is 16384. You may specify only one of `cost` and `N`.
Sources: crypto.md:5242-5247, crypto.md:5159-5160

## na-07
Answer: Exit code 9 (Invalid Argument). It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode does differ: its default is 16 objects. `stream.getDefaultHighWaterMark(objectMode)` returns these defaults.
Sources: stream.md:3464-3468, stream.md:3973-3978

## na-09
Answer: The default is round-robin (`cluster.SCHED_RR`) on every OS except Windows. On Windows the default is `SCHED_NONE`, which leaves distribution to the OS. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles without a large performance cost. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and then an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. If you set `strict: false`, unknown options do not throw.
Sources: util.md:1509-1515, errors.md:2426-2429

## na-11
Answer: Use `'ax'`, which is like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive `x` flag (O_EXCL) may not work on network file systems.
Sources: fs.md:8286-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2257, fs.md:7918-7921

## na-13
Answer: `resolveCaa(hostname)`, shown in the docs as `dnsPromises.resolveCaa()`. It resolves to an array of certification authority authorization (CAA) records, for example `{critical, issue|iodef}` objects.
Sources: dns.md:1301-1307

## na-14
Answer: Port 21. If you set the port to the scheme's default, `url.port` becomes `''`.
Sources: url.md:381-401

## na-15
Answer: `'latin2'` is an alias of `'iso-8859-2'`. This is listed among the encodings supported with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe()` takes memory from the pre-allocated pool only when `size` is less than `Buffer.poolSize >>> 1`, which is half the pool size rounded down (4 KiB with the default pool). The default `Buffer.poolSize` is 8192 bytes, and you can change it. The docs are not consistent here: another passage says the pool is used if `size` is "less than or equal to half" of `Buffer.poolSize`. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838, buffer.md:868-871, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. You cannot pass V8 options like `--max-old-space-size` through the Worker's own `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1175-1182

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback is unusual because it takes only a boolean and no error argument.
Sources: fs.md:2728, fs.md:2744-2758

## na-19
Answer: For the CLI (`--test-concurrency`), the default is `os.availableParallelism() - 1` test files at once. Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1. In the `run()` API, `concurrency` defaults to `false`, which means one file at a time, and `true` means `os.availableParallelism() - 1`.
Sources: cli.md:2283-2286, test.md:1271-1297

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The docs never mention GraphQL or MongoDB; the only built-in database module described is SQLite (`DatabaseSync`).
Sources: sqlite.md:77-134

## na-22
Answer: NOT DOCUMENTED. The docs do not mention Kubernetes or PostgreSQL; they only describe SQLite as a built-in database and the Corepack offline workflow for preparing deploy images.
Sources: sqlite.md:83-84, corepack.md:92-100

## na-23
Answer: NOT DOCUMENTED. The docs give no default for `server.maxConnections`, only that reaching it closes or drops new connections (in cluster mode they are routed to another worker unless `dropMaxConnection` is `true`), and that since v21.0.0 a value of `0` drops all connections where it used to mean `Infinity`.
Sources: net.md:601-621, net.md:307-317

## na-24
Answer: NOT DOCUMENTED. The built-in `WebSocket` is described only as a browser-compatible client implementation, and the only server-side example handles the HTTP `'upgrade'` event and writes a raw `101` handshake before echoing the socket, which is not a full WebSocket server.
Sources: http.md:4229-4236, http.md:725-767

## na-25
Answer: NOT DOCUMENTED. The docs give no request body size limit for `http.createServer`; they document related limits instead: `maxHeaderSize` (16 KiB), `requestTimeout` (300000 ms), and `maxRequestsPerSocket` (0, no limit).
Sources: http.md:3517-3559, http.md:1839-1849, http.md:1882-1891