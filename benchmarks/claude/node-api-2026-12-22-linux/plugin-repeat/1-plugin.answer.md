## na-01
Answer: By default you can register 10 listeners for any single event. It is not a hard cap. The `EventEmitter` still lets you add more listeners, but it prints a "possible EventEmitter memory leak" trace warning to stderr. To change the limit for one emitter, use `emitter.setMaxListeners(n)`. To change it for all emitters, set `events.defaultMaxListeners`, which throws a `RangeError` if the value is not a positive number.
Sources: events.md:1156-1161, events.md:1168-1182

## na-02
Answer: The default `backlog` is 511 (not 512). The OS decides the real queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default `delay` is 1.
Sources: timers.md:234-243

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds) of inactivity after the server finishes writing the last response; then the socket is destroyed. If new data arrives first, the regular `server.timeout` is reset. A value of 0 turns the keep-alive timeout off. Changing the value only affects new connections. `https.Server` has the same 5000 ms default.
Sources: http.md:1919-1933, https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with the `--max-http-header-size` CLI option or the per-server/per-request `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3757-3764, http.md:3553-3556, cli.md:1606

## na-06
Answer: `cost` (alias `N`; only one of the two may be given) must be a power of two greater than one. The default is 16384. A related rule: it is an error when roughly `128 * N * r > maxmem`, and `maxmem` defaults to 32 * 1024 * 1024.
Sources: crypto.md:5155-5168

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default highWaterMark is 65536 bytes (64 KiB). In object mode it is 16 objects. You can change the defaults with `stream.setDefaultHighWaterMark(objectMode, value)`.
Sources: stream.md:3464-3468, stream.md:3478-3481

## na-09
Answer: No, it is not the same on every OS. The default is round-robin (`cluster.SCHED_RR`) everywhere except Windows. On Windows the default leaves distribution to the operating system (`SCHED_NONE`); it will switch to `SCHED_RR` once libuv can distribute IOCP handles without a large performance hit. You can set the policy with `cluster.schedulingPolicy` or with the environment variable `NODE_CLUSTER_SCHED_POLICY` (`'rr'` or `'none'`). The setting is effectively frozen once the first worker is spawned or `.setupPrimary()` is called, whichever comes first.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false`, no error is thrown.
Sources: util.md:1509-1512, errors.md:2426-2427

## na-11
Answer: Use `'ax'`, which is like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading and appending. On POSIX, the exclusive flag fails even for a symlink to a path that does not exist, and it may not work on network file systems.
Sources: fs.md:8283-8294, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2254-2258

## na-13
Answer: `dns.resolveCaa(hostname, callback)` returns CAA records for the hostname; the promise version is `dnsPromises.resolveCaa(hostname)`. The result is an array of objects such as `{critical: 0, iodef: ...}` or `{critical: 128, issue: ...}`.
Sources: dns.md:611-615, dns.md:1301-1307

## na-14
Answer: Port 21. If you set the port to the scheme's default, `url.port` becomes the empty string.
Sources: url.md:381-398

## na-15
Answer: `latin2` resolves to `'iso-8859-2'`. This is listed in the table of encodings supported with full ICU data.
Sources: util.md:1988-1991

## na-16
Answer: The pool is used only for small allocations, and the docs word the threshold two ways. One passage says "less than `Buffer.poolSize >>> 1`" (floor of half the pool). Another says "less than or equal to half `Buffer.poolSize`". `Buffer.alloc()` never uses the pool. `Buffer.poolSize` defaults to 8192 bytes and can be modified.
Sources: buffer.md:826-838, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins: if it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`. You also cannot pass V8 options like `--max-old-space-size` through the Worker's `execArgv`.
Sources: worker_threads.md:1175-1182, worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because other processes may change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated; the docs say to use `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2754-2758, fs.md:2728

## na-19
Answer: By default, the test runner runs `os.availableParallelism() - 1` test files at once. You can change this with `--test-concurrency`. Yes, it changes when isolation is off: if `--experimental-test-isolation` is `'none'`, that flag is ignored and concurrency is 1. All files then run in the current process; the default isolation is `'process'`.
Sources: cli.md:2283-2286, test.md:1294-1297

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:97-106

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB anywhere.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL anywhere.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs describe `server.maxConnections` as an integer threshold but give no default. When the threshold is reached, the connection is closed outside cluster mode, or routed to another worker in cluster mode unless `dropMaxConnection` is `true`. Since v21.0.0, a value of 0 drops all connections; before that, 0 meant Infinity.
Sources: net.md:612-621, net.md:629-631

## na-24
Answer: NOT DOCUMENTED. The docs only describe a browser-compatible `WebSocket` client (added in v22.5.0). The closest server-side material is the `http.Server` `'upgrade'` event, with an example that writes a 101 handshake by hand and echoes the socket. That example is not a full WebSocket server.
Sources: http.md:4236, http.md:1648-1658, http.md:712-767

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` docs list no request body size limit. They document `maxHeaderSize` (default 16384) and `server.maxRequestsPerSocket` (default 0, no limit), but neither limits body size.
Sources: http.md:3517-3559, http.md:1882-1891