## na-01
Answer: By default, 10 listeners per event. It is not a hard cap: Node still adds more listeners but prints a trace warning to stderr about a "possible EventEmitter memory leak". You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. `setMaxListeners` takes precedence over the global default, and setting the global default to a non-positive number throws a `RangeError`.
Sources: events.md:1150-1172

## na-02
Answer: 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-243

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds) of inactivity after the last response is written; then the socket is destroyed. A value of 0 disables the keep-alive timeout. Changing it only affects new connections.
Sources: http.md:1913-1933

## na-05
Answer: The default is 16 KiB. It changed in v13.13.0, when it went from 8 KiB to 16 KiB. You can configure it with `--max-http-header-size`, or with the `maxHeaderSize` option per server or request.
Sources: cli.md:1594-1606; http.md:3749-3764

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You can specify only one of `cost` or `N`.
Sources: crypto.md:5157-5164, 5243-5247

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: 65536 bytes (64 KiB) by default. Object mode differs: its default is 16 (objects).
Sources: stream.md:3456-3468, 3598-3600, 3974-3976

## na-09
Answer: By default, the primary process uses round-robin (`SCHED_RR`): it accepts connections and distributes them across the workers. This is the default on all platforms except Windows. Windows leaves distribution to the operating system (`SCHED_NONE`), and the docs say it will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`).
Sources: cluster.md:98-109, 879-896

## na-10
Answer: Yes, by default. The `strict` option defaults to `true`, which throws an error when unknown arguments appear or when arguments don't match their configured `type`. Set `strict: false` to avoid this.
Sources: util.md:1509-1512

## na-11
Answer: `'ax'` works like `'a'` but fails if the path exists. `'ax+'` does the same for read-and-append (`'a+'`).
Sources: fs.md:8289-8294

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner). On Windows, only `S_IRUSR` and `S_IWUSR` are available.
Sources: fs.md:2254-2257, 7919, 7960

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` / `resolver.resolveCaa()`. It resolves CAA (certification authority authorization) records.
Sources: dns.md:437, 592-615, 1293-1303

## na-14
Answer: Port 21.
Sources: url.md:393

## na-15
Answer: `'iso-8859-2'`.
Sources: util.md:1991

## na-16
Answer: `Buffer.poolSize` defaults to 8192 bytes. `Buffer.allocUnsafe()` takes memory from the pool only for small sizes, but the docs word the cutoff in two ways:
- Line 830 says the size must be less than `Buffer.poolSize >>> 1`, which is 4 KiB with the default pool size (line 868 also says "less than").
- Lines 836 and 5481 say "less than or equal to half" of `Buffer.poolSize`.

`Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838, 868, 1496-1502, 5481

## na-17
Answer: `--max-old-space-size` wins: if it is set, it overrides `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1175-1182

## na-18
Answer: It creates a race condition, because other processes may change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it doesn't exist.
Sources: fs.md:2754-2758

## na-19
Answer: The default is `os.availableParallelism() - 1` test files at once, set by `--test-concurrency`. If isolation is turned off (`--experimental-test-isolation=none`), that flag is ignored and concurrency is 1. All files are then imported into the runner process, and their top-level tests run with a concurrency of one.
Sources: cli.md:2274-2286; test.md:449-465

## na-20
Answer: No. The suffix match is case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-105

## na-21
Answer: NOT DOCUMENTED. The docs searched have no GraphQL or MongoDB client in the built-in modules.
Sources: grep of all docs/*.md for "GraphQL" and "MongoDB" (no matches)

## na-22
Answer: NOT DOCUMENTED. The docs searched cover neither Kubernetes deployment nor a PostgreSQL client (the only built-in database module documented is `sqlite`).
Sources: grep of all docs/*.md for "Kubernetes" and "PostgreSQL" (no matches)

## na-23
Answer: NOT DOCUMENTED. The docs give `server.maxConnections` only as an `{integer}` with no default. When it is reached, Node closes the connection (or in cluster mode routes it to another worker unless `dropMaxConnection` is set). Since v21.0.0, setting it to 0 drops all connections, where before 0 was treated as `Infinity`.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. The docs describe only a browser-compatible `WebSocket` client (global, stable since v22.4.0, disabled with `--no-experimental-websocket`). They mention WebSocket only as an example of an upgraded protocol in `http`, not as a server API.
Sources: globals.md:1150-1168; http.md:1708-1711, 4229-4236

## na-25
Answer: NOT DOCUMENTED. The http docs give no default request body size limit. The size limits they document are for headers: `maxHeaderSize` / `--max-http-header-size`, 16 KiB by default.
Sources: http.md:3548-3554, 3749-3764 (grep of docs for "request body" or a body size limit found no such limit)