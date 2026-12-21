## na-01
Answer: The default is 10 listeners per event. Adding more makes Node print a "possible EventEmitter memory leak" trace warning to stderr. It is not a hard cap: the extra listeners are still added. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, where `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, which throws a `RangeError` if the value is not a positive number. `setMaxListeners` takes precedence over `defaultMaxListeners`.
Sources: events.md:1015-1024, events.md:1150-1175

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: `keepAliveTimeout` defaults to 5000 ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:3548-3552, https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with `--max-http-header-size`, or per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764, http.md:3553-3556, cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You may specify only one of `cost` and `N`.
Sources: crypto.md:5242-5247 (the same text for `crypto.scrypt` is at crypto.md:5159-5160)

## na-07
Answer: Exit code 9, Invalid Argument. It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects. You can read these defaults with `stream.getDefaultHighWaterMark(objectMode)` and change them with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3464-3468, stream.md:3478-3481, stream.md:3597-3600

## na-09
Answer: The default is round-robin (`cluster.SCHED_RR`) on every OS except Windows, where distribution is left to the OS (`SCHED_NONE`). Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is effectively frozen once the first worker is spawned or `.setupPrimary()` is called.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1512, errors.md:2426-2427

## na-11
Answer: `'ax'`, which is like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive `x` flag (`O_EXCL`) might not work with network file systems.
Sources: fs.md:8286-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2257, fs.md:7918-7921

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: Port 21. Setting the port to the scheme's default makes `port` an empty string.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'`. `latin2` is listed as one of its aliases among the encodings supported with full ICU data.
Sources: util.md:1988-1991

## na-16
Answer: `Buffer.allocUnsafe()`, along with `Buffer.from(array)`, `Buffer.from(string)` and `Buffer.concat()`, may use the shared pool when `size` is no more than half of `Buffer.poolSize`. The docs word this two ways: "less than or equal to half" in one place, and "less than `Buffer.poolSize >>> 1`" in another. `Buffer.alloc()` and `allocUnsafeSlow()` never use the pool. `Buffer.poolSize` defaults to 8192 bytes and can be modified.
Sources: buffer.md:826-838, buffer.md:1502-1505, buffer.md:5479-5483

## na-17
Answer: `--max-old-space-size` wins: if it is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Separately, V8 options such as `--max-old-space-size` are not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1175-1182, worker_threads.md:1149-1151

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback does not follow the usual err-first convention.
Sources: fs.md:2728, fs.md:2745-2749, fs.md:2754-2758

## na-19
Answer: The test runner CLI runs up to `os.availableParallelism() - 1` test files at once by default (`--test-concurrency`). If `--experimental-test-isolation` is `'none'`, that flag is ignored and concurrency is 1. For the programmatic `run()`, the `concurrency` option defaults to `false`, which means one file at a time.
Sources: cli.md:2283-2286, test.md:1273-1279

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB anywhere.
Sources: none (no indexed document mentions either term)

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL anywhere.
Sources: none (no indexed document mentions either term)

## na-23
Answer: NOT DOCUMENTED. The docs give the type ({integer}) and what happens when the limit is reached: without cluster mode the connection is closed, and in cluster mode it is routed to another worker unless `server.dropMaxConnection` is `true`. Excess connections are dropped and a `'drop'` event is emitted. No default value is stated.
Sources: net.md:612-621, net.md:629-631, net.md:307-317

## na-24
Answer: NOT DOCUMENTED. Node has a built-in browser-compatible `WebSocket`, which can be disabled with `--no-experimental-websocket`. Beyond that, the docs only show a raw `'upgrade'` event example that hand-writes a 101 handshake and echoes the socket, and mention HTTP/2 extended CONNECT (`enableConnectProtocol`) for tunnelling protocols such as WebSockets. No built-in WebSocket server API is described.
Sources: globals.md:1165-1168, http.md:4236, http.md:716-767, http2.md:3731-3740

## na-25
Answer: NOT DOCUMENTED. The docs give limits for headers (`maxHeaderSize`, 16 KiB by default) and say you can use the `Content-Length` header to limit body size. They state no default maximum for the request body.
Sources: http.md:3553-3556, http.md:401-435