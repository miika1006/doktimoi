## na-01
Answer: By default, a single event can have up to 10 listeners. It is not a hard cap: Node still lets you add more listeners, but it prints a warning to stderr about a "possible EventEmitter memory leak" (a `MaxListenersExceededWarning`). You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. The value must be a positive number, otherwise a `RangeError` is thrown. `setMaxListeners(n)` takes precedence over `defaultMaxListeners`.
Sources: events.md:1150-1189; process.md:628-638; process.md:685-687

## na-02
Answer: The `backlog` default is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: The default `keepAliveTimeout` is 5000 ms. This is how long the server waits for more incoming data after it has finished writing the last response, before it destroys the socket.
Sources: http.md:3548-3552

## na-05
Answer: The default limit is 16 KiB (16384 bytes). You can change it with the `--max-http-header-size` CLI option or the `maxHeaderSize` option for servers and client requests. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764; cli.md:1606; http.md:3838-3841

## na-06
Answer: `cost` must be a power of two greater than one. The default is 16384. This applies to both `crypto.scrypt` and `scryptSync`.
Sources: crypto.md:5159-5160; crypto.md:5242-5244

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default `highWaterMark` is 65536 (64 KiB). Object mode is different: there the default is 16 (objects). You can change the default with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3464-3468; stream.md:3478-3481

## na-09
Answer: The default is round-robin (`SCHED_RR`): the primary process accepts connections and hands them out to workers in turn, with some built-in logic to avoid overloading a worker. It is not the same on every OS. Windows is the exception, where the default leaves distribution to the operating system (the primary creates the listen socket and workers accept connections directly). You can change the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`).
Sources: cluster.md:98-109; cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument that is not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Set `strict: false` to avoid the error.
Sources: util.md:1509-1512; errors.md:2426-2427

## na-11
Answer: `'ax'`: like `'a'` (append) but fails if the path exists. There is also `'ax+'`, which reads and appends and also fails if the path exists. The exclusive flag may not work on network file systems.
Sources: fs.md:8289-8294; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2250-2264

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)`. It resolves CAA records.
Sources: dns.md:606-615; dns.md:1301-1307

## na-14
Answer: 21.
Sources: url.md:381-398

## na-15
Answer: `'iso-8859-2'`. This is listed under the encodings supported by default with full ICU data; support depends on how Node was built.
Sources: util.md:1979-1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). The same section also says `allocUnsafe(size).fill(fill)` uses the pool when `size` is less than or equal to half of `poolSize`, so the two lines differ slightly at exactly half. `Buffer.poolSize` defaults to 8192 bytes and can be changed.
Sources: buffer.md:826-838; buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options like `--max-old-space-size` are not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1175-1182; worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because other processes may change the file between the two calls. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated, and its callback is inconsistent with other Node callbacks (it takes only a boolean); use `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2728; fs.md:2745-2758

## na-19
Answer: By default it runs `os.availableParallelism() - 1` test files at once. Yes, it changes: if isolation (`--experimental-test-isolation`) is set to `'none'`, the `--test-concurrency` flag is ignored and concurrency is 1, with all files running in the current process.
Sources: cli.md:2283-2286; test.md:1294-1297

## na-20
Answer: No. `path.basename` compares the suffix case-sensitively, even on Windows. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:96-106

## na-21
Answer: NOT DOCUMENTED. A search for GraphQL and MongoDB found nothing on either in the documents.
Sources: none

## na-22
Answer: NOT DOCUMENTED. A search for Kubernetes and PostgreSQL found nothing on either in the documents.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The documents say what happens when the `maxConnections` threshold is reached (the connection is closed, or in cluster mode routed to another worker), and that since v21.0.0 a value of 0 drops all connections (it used to mean Infinity), but they give no default value.
Sources: net.md:612-621

## na-24
Answer: NOT DOCUMENTED. The documents only describe a browser-compatible `WebSocket` client (added in v22.5.0) and an HTTP `'upgrade'` event example that writes a 101 handshake and echoes the socket. They do not show a built-in WebSocket server.
Sources: http.md:4236; http.md:725-767

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` options cover header limits (`maxHeaderSize` of 16 KiB, `maxHeadersCount` of 2000) and timeouts, but give no default limit on request body size.
Sources: http.md:3517-3571; http.md:1824-1826; http.md:3757-3764