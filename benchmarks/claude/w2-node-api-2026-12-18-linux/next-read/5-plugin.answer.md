## na-01
Answer: The default is 10 listeners per event. It is not a hard limit. Node still lets you add more listeners, but it prints a trace warning to stderr about a "possible EventEmitter memory leak". You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. The per-emitter `setMaxListeners(n)` takes precedence over `events.defaultMaxListeners`. If `defaultMaxListeners` is not a positive number, a `RangeError` is thrown. The `--trace-warnings` flag shows the stack trace for the warning.
Sources: events.md:1150-1196

## na-02
Answer: 511 (not 512). The actual queue length is decided by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:402-426

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default `delay` is 1.
Sources: timers.md:234-248

## na-04
Answer: 5000 ms (5 seconds) by default (`server.keepAliveTimeout`, also the `keepAliveTimeout` option of `http.createServer`). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:3548-3552; https.md:225-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with `--max-http-header-size`, or per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764; http.md:3553-3556; cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`; only one of the two may be given) must be a power of two greater than one. The default is 16384.
Sources: crypto.md:5159-5160 (crypto.scrypt); crypto.md:5242-5247

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: 65536 bytes (64 KiB) by default. Object mode differs: its default is 16 (objects).
Sources: stream.md:3464-3468; stream.md:3973-3976

## na-09
Answer: By default it uses round-robin: the primary process accepts connections and hands them to the workers in turn. This is not the same on every OS. Round-robin (`SCHED_RR`) is the default everywhere except Windows. On Windows the default leaves distribution to the OS (`SCHED_NONE`) until libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or with the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`).
Sources: cluster.md:98-105; cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument that is not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1515; errors.md:2426-2427

## na-11
Answer: `'ax'` works like `'a'` but fails if the path exists. `'ax+'` does the same for reading plus appending. The exclusive flag may not work on network file systems.
Sources: fs.md:8286-8295; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200`.
Sources: fs.md:2254-2258

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API.
Sources: dns.md:606-615; dns.md:1301-1307

## na-14
Answer: 21 (when the port is an empty string, it depends on the scheme).
Sources: url.md:388-399

## na-15
Answer: `'iso-8859-2'`.
Sources: util.md:1988-1991

## na-16
Answer: The pool is used for `Buffer.allocUnsafe()` (and also `Buffer.from(array)`, `Buffer.from(string)` and `Buffer.concat()`) only when `size` is less than `Buffer.poolSize >>> 1`, which is half the pool size rounded down. A different passage says `allocUnsafe(size).fill(fill)` uses the pool when `size` is less than or equal to half of `Buffer.poolSize`. `Buffer.poolSize` defaults to 8192 bytes, and you can change it. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838; buffer.md:1496-1505

## na-17
Answer: `--max-old-space-size` wins: if it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`. Also, V8 options like `--max-old-space-size` are not supported inside the Worker's `execArgv`.
Sources: worker_threads.md:1175-1182; worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because another process may change the file between the check and the open, read or write. The docs say to open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated; use `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2728; fs.md:2754-2758

## na-19
Answer: For the CLI (`--test-concurrency`), the default is `os.availableParallelism() - 1` files at once. Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1. For the programmatic `run()`, `concurrency` defaults to `false`, meaning one file at a time. There, `isolation` defaults to `'process'`; with `'none'`, all test files run in the current process.
Sources: cli.md:2274-2286; test.md:1271-1299

## na-20
Answer: No. `basename` compares the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. Searches for GraphQL and MongoDB found nothing; the docs only cover general clients such as `http.request`.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Searches for Kubernetes and PostgreSQL found nothing in the documentation.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs do not give a default value. They say `server.maxConnections` is an integer. When the limit is reached, Node closes the connection, or in cluster mode sends it to another worker unless `dropMaxConnection` is `true`. Since v21.0.0, a value of 0 drops all incoming connections (previously 0 meant Infinity).
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. There is no built-in WebSocket server API. The docs describe a browser-compatible `WebSocket` client, an `http` `'upgrade'` event example that writes a 101 handshake by hand and echoes the socket, and HTTP/2's extended CONNECT (`enableConnectProtocol`) for tunneling protocols such as WebSockets.
Sources: http.md:4229-4236; http.md:716-767; http2.md:3729-3745

## na-25
Answer: NOT DOCUMENTED. The docs do not give a default maximum request body size for `http.createServer`; they only document related limits such as `maxHeaderSize` (16 KiB) and `maxRequestsPerSocket` (default 0, no limit).
Sources: http.md:3553-3556; http.md:1882-1891