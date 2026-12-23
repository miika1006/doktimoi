## na-01
Answer: By default you can register at most 10 listeners for any single event. This is not a hard cap. The emitter still accepts more listeners, but it prints a "possible EventEmitter memory leak" trace warning to stderr. The warning's name is `MaxListenersExceededWarning`, and it carries `emitter`, `type` and `count` properties. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for every emitter with `events.defaultMaxListeners`. Setting it to a value that is not a positive number throws a `RangeError`. `setMaxListeners(n)` takes precedence over `events.defaultMaxListeners`.
Sources: events.md:1150-1182, events.md:1197-1201

## na-02
Answer: The `backlog` default is 511 (not 512). The actual queue length is decided by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket. A value of 0 disables the keep-alive timeout. Changing the value only affects new connections.
Sources: http.md:1919-1933, https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with the `--max-http-header-size` CLI option, or with the `maxHeaderSize` option for servers and client requests. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764, http.md:3553-3559, cli.md:1606

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. Only one of `cost` and `N` may be given. There is also a memory limit: it is an error when roughly `128 * N * r > maxmem`, where `maxmem` defaults to 32 * 1024 * 1024.
Sources: crypto.md:5158-5168, crypto.md:5242-5244

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 (objects). The default was raised in v22.0.0. You can read and change the defaults with `stream.getDefaultHighWaterMark` and `stream.setDefaultHighWaterMark`.
Sources: stream.md:3952-3980, stream.md:3464-3481

## na-09
Answer: The default is round-robin (`SCHED_RR`) on every OS except Windows, where distribution is left to the OS (`SCHED_NONE`). Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is frozen once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, so an undeclared argument throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1512, errors.md:2426-2429

## na-11
Answer: `'ax'`, which is like `'a'` but fails if the path exists. There is also `'ax+'`, which is like `'a+'` but fails if the path exists. The exclusive flag may not work on network file systems.
Sources: fs.md:8286-8294, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It resolves `CAA` records.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: 21. If you set the port to the scheme's default, `port` becomes the empty string.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'`. This is from the table of encodings supported by default with full ICU data; which encodings are available depends on the Node.js build configuration.
Sources: util.md:1979-1993

## na-16
Answer: `Buffer.allocUnsafe` uses the pool only when `size` is less than `Buffer.poolSize >>> 1`, that is, about half the pool size. The `Buffer.alloc` comparison text says "less than or equal to half". `Buffer.alloc` never uses the pool. `Buffer.poolSize` defaults to 8192 bytes.
Sources: buffer.md:826-838, buffer.md:1502

## na-17
Answer: The command-line `--max-old-space-size` wins: if it is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Separately, V8 options such as `--max-old-space-size` are not supported in a Worker's own `execArgv`.
Sources: worker_threads.md:1175-1185, worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist. Also, `fs.exists` is deprecated (use `fs.stat()` or `fs.access()`), and its callback is inconsistent with other Node callbacks because it gets only a boolean.
Sources: fs.md:2728-2760

## na-19
Answer: By default it runs `os.availableParallelism() - 1` test files at once (set with `--test-concurrency`). Yes, that changes without isolation: when `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1. Isolation defaults to `'process'`.
Sources: cli.md:2283-2286, test.md:1294-1297

## na-20
Answer: No. `basename` compares the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB.
Sources: none (index search for graphql and mongodb found no matches)

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL.
Sources: none (index search for kubernetes and postgresql found no matches)

## na-23
Answer: NOT DOCUMENTED. The documents give no default value. They say only what happens when the threshold is reached: the connection is closed, or in cluster mode it is routed to another worker unless `dropMaxConnection` is set. They also note that since v21.0.0, a value of 0 drops all connections; earlier it meant Infinity.
Sources: net.md:612-631

## na-24
Answer: NOT DOCUMENTED. The documents describe only a browser-compatible `WebSocket`, added in v22.5.0, and an `'upgrade'` event example where the server writes a 101 handshake by hand and echoes the socket. They give no WebSocket server API.
Sources: http.md:4229-4236, http.md:769-808

## na-25
Answer: NOT DOCUMENTED. The documents give no default request body size limit for `http.createServer`. The related defaults they do list are a 16 KiB header size, 2000 headers, and `maxRequestsPerSocket` 0 (no limit).
Sources: http.md:3517-3559, http.md:1824-1826, http.md:1882-1891