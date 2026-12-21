## na-01
Answer: The default is 10 listeners per event. Adding more makes Node print a "possible EventEmitter memory leak" warning to stderr. It is not a hard cap: the listeners are still added. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, where `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, which throws a `RangeError` if the value is not a positive number. `setMaxListeners` takes precedence over `defaultMaxListeners`.
Sources: events.md:1009-1024, events.md:1150-1189

## na-02
Answer: 511 (not 512). The actual queue length is decided by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:402-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:222-248

## na-04
Answer: 5000 ms (5 seconds), set by `server.keepAliveTimeout` or the `keepAliveTimeout` option of `createServer`. This is how long the server waits for more incoming data after it finishes writing the last response before it destroys the socket.
Sources: http.md:3548-3552, https.md:225-233

## na-05
Answer: The default is 16 KiB (16384 bytes). It can be set with the `--max-http-header-size` CLI option or overridden per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764, http.md:3553-3556, cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You can specify only one of `cost` and `N`.
Sources: crypto.md:5159-5160, crypto.md:5242-5247

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4323-4363

## na-08
Answer: The default is 65536 bytes (64 KiB). Object mode streams differ: their default is 16 (objects).
Sources: stream.md:3456-3468, stream.md:3973-3978

## na-09
Answer: The default is round-robin (`SCHED_RR`) on every OS except Windows, where it is `SCHED_NONE` (the OS decides). The docs say Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. You can set the policy through `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). It is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and then an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1494-1515, errors.md:2418-2429

## na-11
Answer: `'ax'`, which is like `'a'` but fails if the path exists. `'ax+'` does the same for read-and-append.
Sources: fs.md:8281-8297

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200`. On Windows only the write permission can be changed, and owner, group and others are not distinguished.
Sources: fs.md:2248-2260, fs.md:2294-2296

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API.
Sources: dns.md:592-615, dns.md:1293-1307

## na-14
Answer: Port 21.
Sources: url.md:370-399

## na-15
Answer: `'iso-8859-2'`. It is listed under encodings supported with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `allocUnsafe` uses the pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). The same section also says "less than or equal to half". `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc` never uses the pool.
Sources: buffer.md:826-838, buffer.md:1496-1505

## na-17
Answer: `--max-old-space-size` wins: if it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`. V8 options such as `--max-old-space-size` are not supported in a Worker's `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1175-1189

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()` instead), and its callback has an unusual signature with no `err` parameter.
Sources: fs.md:2728-2782

## na-19
Answer: By default it runs `os.availableParallelism() - 1` files at once (set with `--test-concurrency`). Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1.
Sources: cli.md:2274-2286

## na-20
Answer: No. The suffix match is case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`, even though Windows treats the two names as the same file.
Sources: path.md:69-109

## na-21
Answer: NOT DOCUMENTED. Neither "GraphQL" nor "MongoDB" appears anywhere in the documentation.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Neither "Kubernetes" nor "PostgreSQL" appears anywhere in the documentation.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs say that when connections reach the `server.maxConnections` threshold, Node closes the connection (or in cluster mode routes it to another worker by default). Since v21.0.0, setting it to `0` drops all connections, where `0` used to mean `Infinity`. No default value is given.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. The docs only describe a browser-compatible `WebSocket` client (added in v22.5.0). The nearest thing is an example that handles the HTTP `'upgrade'` event: it writes a `101 Web Socket Protocol Handshake` response by hand and echoes the socket. HTTP/2 can tunnel protocols such as WebSockets through `enableConnectProtocol` (Extended CONNECT).
Sources: http.md:4229-4236, http.md:706-767, http2.md:3729-3745

## na-25
Answer: NOT DOCUMENTED. The docs give no default request body size limit for `http.createServer`. The related limits they document are headers (`maxHeaderSize`, 16 KiB) and requests per socket (`maxRequestsPerSocket`, default 0 = no limit).
Sources: http.md:3517-3559, http.md:1876-1891, http.md:1424-1443