## na-01
Answer: By default you can register up to 10 listeners on any single event. It is not a hard cap. The emitter still accepts more listeners, but it prints a "possible EventEmitter memory leak" warning to stderr (a `MaxListenersExceededWarning`). You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. The value must be a positive number, otherwise a `RangeError` is thrown. `setMaxListeners` takes precedence over `defaultMaxListeners`.
Sources: events.md:1156-1201

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:409-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: The default `keepAliveTimeout` is 5000 ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:3548-3552; https.md:231-233

## na-05
Answer: The default limit is 16 KiB (16384 bytes). You can change it with `--max-http-header-size`, or per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3757-3764; http.md:3553-3556; cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one, and the default is 16384. You may give only one of `cost` and `N`. It is also an error when roughly `128 * N * r > maxmem` (the default `maxmem` is 32 MiB).
Sources: crypto.md:5130-5170

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 (objects).
Sources: stream.md:3464-3468; stream.md:3973-3976

## na-09
Answer: The default is round-robin (`SCHED_RR`) on every OS except Windows, where distribution is left to the operating system (`SCHED_NONE`). You can set it with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is effectively frozen once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. If you set `strict: false`, unknown options do not throw.
Sources: util.md:1509-1515; errors.md:2426-2427

## na-11
Answer: `'ax'` is like `'a'` (append) but fails if the path exists. `'ax+'` does the same for read-and-append. The exclusive flag may not work on network file systems.
Sources: fs.md:8286-8295; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200`.
Sources: fs.md:2254-2258

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API.
Sources: dns.md:606-615; dns.md:1301-1307

## na-14
Answer: Port 21. When the port is an empty string, it depends on the scheme, and for "ftp" that is 21.
Sources: url.md:388-398

## na-15
Answer: `'iso-8859-2'`. `latin2` is listed as one of its aliases, under the encodings supported by default with full ICU data.
Sources: util.md:1988-1991

## na-16
Answer: `Buffer.allocUnsafe()` takes memory from the pool only when `size` is less than `Buffer.poolSize >>> 1`, which is half the pool size rounded down (4 KiB with the default). The pool defaults to 8192 bytes, and you can change it. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:830-838; buffer.md:867-869; buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins. If it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options like `--max-old-space-size` are not supported in the Worker's own `execArgv`.
Sources: worker_threads.md:1175-1182; worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback has an unusual signature with no `err` argument.
Sources: fs.md:2728; fs.md:2745-2758

## na-19
Answer: With the CLI, the default is `os.availableParallelism() - 1` files at once. If isolation is set to `'none'`, the `--test-concurrency` flag is ignored and concurrency is 1. For the `run()` API, `concurrency` defaults to `false`, which runs one file at a time, and `true` means `os.availableParallelism() - 1`.
Sources: cli.md:2283-2286; test.md:1271-1297

## na-20
Answer: No. `basename` treats the suffix as case-sensitive even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:94-106

## na-21
Answer: NOT DOCUMENTED. Searches for GraphQL and MongoDB found no matches in the docs.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Searches for Kubernetes and PostgreSQL found no matches in the docs.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs give no default value. They only describe the behavior at the threshold: outside cluster mode the connection is closed, and in cluster mode it is routed to another worker unless `server.dropMaxConnection` is `true`. They also mention a `'drop'` event.
Sources: net.md:612-631; net.md:307-317

## na-24
Answer: NOT DOCUMENTED. The docs describe a browser-compatible `WebSocket` client global and give an example of handling the HTTP `'upgrade'` event with a manually written 101 handshake. HTTP/2 can enable the Extended CONNECT protocol with `enableConnectProtocol` for things like WebSockets. None of this is a built-in WebSocket server API.
Sources: http.md:4229-4236; http.md:725-767; http2.md:3731-3763

## na-25
Answer: NOT DOCUMENTED. The docs give no default request body size limit for `http.createServer`. They only document related limits: `maxHeaderSize` (16 KiB), `maxRequestsPerSocket` (default 0, no limit), and handling of `Expect: 100-continue`.
Sources: http.md:3517-3559; http.md:1882-1891; http.md:1430-1443