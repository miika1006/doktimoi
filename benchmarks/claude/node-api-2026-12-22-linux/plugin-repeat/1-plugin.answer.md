## na-01
Answer: The default is 10 listeners for any single event. It is not a hard cap. The EventEmitter still lets you add more listeners, but it prints a trace warning to stderr saying a "possible EventEmitter memory leak" was detected. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. Changing `events.defaultMaxListeners` also affects emitters that already exist, and `setMaxListeners` takes precedence over it. If `defaultMaxListeners` is set to something that is not a positive number, a `RangeError` is thrown.
Sources: events.md:1156-1172

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Delays that are not integers are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket. A value of 0 turns the keep-alive timeout off. Changing the value only affects new connections. `https.Server` uses the same 5000 ms default.
Sources: http.md:1919-1933; https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with the `--max-http-header-size` CLI option, or override it for a server or client request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764; cli.md:1594-1606; http.md:3838-3841

## na-06
Answer: `cost` (N) must be a power of two greater than one. The default is 16384. This applies to both `crypto.scrypt` and `crypto.scryptSync`.
Sources: crypto.md:5159-5160; crypto.md:5242-5244

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default highWaterMark is 65536 bytes (64 KiB). Object mode is different: there the default is 16 (objects). You can change the defaults with `stream.setDefaultHighWaterMark(objectMode, value)`.
Sources: stream.md:3464-3481

## na-09
Answer: The default is round-robin (`cluster.SCHED_RR`) on every operating system except Windows. On Windows the distribution is left to the operating system (`SCHED_NONE`); the docs say Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is fixed once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument that is not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. If you set `strict: false`, no error is thrown.
Sources: util.md:1509-1512; errors.md:2426-2427

## na-11
Answer: `'ax'` works like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag `'x'` (`O_EXCL`) might not work on network file systems.
Sources: fs.md:8286-8295; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200`.
Sources: fs.md:2254-2264

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve CAA records.
Sources: dns.md:606-615; dns.md:1301-1307

## na-14
Answer: Port 21. An empty port means the scheme's default is used, and setting the port to the scheme's default turns it into `''`.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'`. `latin2` is one of its aliases when full ICU data is available.
Sources: util.md:1988-1993

## na-16
Answer: `Buffer.allocUnsafe()` slices from the pre-allocated pool when the size is less than `Buffer.poolSize >>> 1`, which is half the pool size (4 KiB with the default). One passage says "less than or equal to half" of `Buffer.poolSize` (buffer.md:832-838), so the docs are slightly inconsistent about the boundary. `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838; buffer.md:855-870; buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. V8 options such as `--max-old-space-size` are not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1175-1185; worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because another process may change the file between the check and the `open`/`readFile`/`writeFile` call. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated; the docs recommend `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2728; fs.md:2754-2758

## na-19
Answer: By default the CLI runs up to `os.availableParallelism() - 1` test files at the same time. Yes, it changes: if `--experimental-test-isolation` is `'none'`, the `--test-concurrency` flag is ignored and concurrency is 1. The default isolation is `'process'`, where each test file runs in its own child process.
Sources: cli.md:2283-2286; test.md:1294-1297

## na-20
Answer: No. `basename` compares the suffix case-sensitively, even on Windows. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documentation does not mention GraphQL or MongoDB anywhere.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documentation does not mention Kubernetes or PostgreSQL anywhere.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs describe what happens at the `server.maxConnections` threshold: outside cluster mode the connection is closed, and in cluster mode it is routed to another worker by default unless `dropMaxConnection` is `true`. Since v21.0.0, setting it to 0 drops all connections (previously 0 meant Infinity). No default value is stated.
Sources: net.md:612-621; net.md:629-631

## na-24
Answer: NOT DOCUMENTED. The docs only mention a browser-compatible `WebSocket` client (added in v22.5.0) and an example that handles an HTTP `'upgrade'` event with a raw socket; there is no built-in WebSocket server API.
Sources: http.md:4229-4236; http.md:769-808

## na-25
Answer: NOT DOCUMENTED. No default request body size limit is documented for `http.createServer`. The docs only give limits on headers (`maxHeaderSize` of 16 KiB, `maxHeadersCount` of 2000) and say to use `Content-Length` to limit a body's size.
Sources: http.md:401-435; http.md:1824-1826; http.md:3757-3764