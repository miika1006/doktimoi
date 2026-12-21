## na-01
Answer: By default, an `EventEmitter` allows 10 listeners for any single event. This is not a hard cap. More listeners can still be added, but Node prints a "possible EventEmitter memory leak" trace warning to stderr (`MaxListenersExceededWarning`). You can change the limit for one emitter with `emitter.setMaxListeners(n)`, which takes precedence, or for all emitters with `events.defaultMaxListeners`. A value that is not a positive number throws a `RangeError`.
Sources: events.md:1150-1201

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:402-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: The default `keepAliveTimeout` is 5000 ms (5 seconds). This is how long the server waits for more incoming data after it has finished writing the last response before it destroys the socket.
Sources: http.md:3548-3552; https.md:231-233

## na-05
Answer: The default limit is 16 KiB (16384 bytes). You can change it with `--max-http-header-size` or override it per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default rose from 8 KiB to 16 KiB.
Sources: http.md:3749-3764; http.md:3553-3556; cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You can specify only one of `cost` and `N`.
Sources: crypto.md:5140-5160; crypto.md:5242-5247

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects.
Sources: stream.md:3464-3468; stream.md:3973-3976

## na-09
Answer: The default is round-robin (`SCHED_RR`) on every OS except Windows. On Windows the distribution is left to the OS (`SCHED_NONE`). You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false`, no error is thrown.
Sources: util.md:1494-1515; errors.md:2418-2429

## na-11
Answer: `'ax'` works like `'a'` (append, create if missing) but fails if the path exists. `'ax+'` does the same for reading and appending.
Sources: fs.md:8281-8297

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner). On Windows only the write permission can be changed, and owner, group and others are not distinguished.
Sources: fs.md:2248-2260; fs.md:2294-2296

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It is also what `dns.resolve()` uses for the `'CAA'` record type.
Sources: dns.md:592-615; dns.md:1293-1307; dns.md:421-445

## na-14
Answer: Port 21. When the URL's port is an empty string, the port depends on the scheme, and for `"ftp"` it is 21.
Sources: url.md:370-399

## na-15
Answer: `'iso-8859-2'` (this is listed under encodings supported with full ICU data).
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). `Buffer.poolSize` defaults to 8192 bytes and can be changed.
Sources: buffer.md:826-830; buffer.md:1496-1505

## na-17
Answer: The command-line `--max-old-space-size` wins: it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options such as `--max-old-space-size` are not supported in the Worker's own `execArgv`.
Sources: worker_threads.md:1148-1152; worker_threads.md:1180-1182

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open, read or write call. Instead, open, read or write the file directly and handle the error if it does not exist. In addition, `fs.exists()` is deprecated (use `fs.stat()` or `fs.access()`), and its callback has an inconsistent signature: only one boolean, with no `err` parameter.
Sources: fs.md:2728-2782

## na-19
Answer: The default is `os.availableParallelism() - 1` test files at a time, and `--test-concurrency` sets it. Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1.
Sources: cli.md:2274-2286

## na-20
Answer: No. `basename` treats the suffix as case-sensitive even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:69-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB at all.
Sources: none (index search for "GraphQL" and "MongoDB" found no matches)

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL.
Sources: none (index search for "Kubernetes" and "PostgreSQL" found no matches)

## na-23
Answer: NOT DOCUMENTED. The documents give no default for `server.maxConnections`. They say that when the threshold is reached, Node closes the connection (outside cluster mode) or routes it to another worker (in cluster mode), and that since v21.0.0 setting it to 0 drops all connections (earlier, 0 meant Infinity).
Sources: net.md:601-621; net.md:299-317

## na-24
Answer: NOT DOCUMENTED. The documents describe only a browser-compatible `WebSocket` (client) global, added in v22.5.0. For servers they show only a generic `'upgrade'` event example, where the code writes a 101 handshake response by hand and echoes the socket.
Sources: http.md:4229-4236; http.md:706-808

## na-25
Answer: NOT DOCUMENTED. The documents give no default limit on request body size for `http.createServer`. They document related limits instead: `maxHeaderSize` defaults to 16384 bytes, `maxRequestsPerSocket` to 0 (no limit), and `request.maxHeadersCount` to 2000.
Sources: http.md:3478-3559; http.md:1876-1891; http.md:1070-1074