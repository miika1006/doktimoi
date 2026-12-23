## na-01
Answer: By default an event can have up to 10 listeners. It is not a hard cap. Node still lets you add more listeners, but it prints a "possible EventEmitter memory leak" trace warning to stderr. The warning's name is `MaxListenersExceededWarning`, and it carries `emitter`, `type` and `count` properties. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. `setMaxListeners` takes precedence. Setting `defaultMaxListeners` to anything other than a positive number throws a `RangeError`.
Sources: events.md:1156-1201

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings, such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: 5000 ms (5 seconds) by default. This is `keepAliveTimeout`: how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:3548-3552; http.md:1919

## na-05
Answer: The default is 16 KiB (16384 bytes), set by `--max-http-header-size`. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB. The `maxHeaderSize` option can override it per request.
Sources: cli.md:1594-1606; http.md:3838-3841

## na-06
Answer: `cost` must be a power of two greater than one. The default is 16384.
Sources: crypto.md:5242-5244 (scryptSync options); crypto.md:5155-5174 (scrypt)

## na-07
Answer: Exit code 9 (Invalid Argument). It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 (objects). You can change the defaults with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3464-3481

## na-09
Answer: The default is round-robin (`SCHED_RR`) on every OS except Windows, where the OS handles distribution (`SCHED_NONE`). Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles without a large performance hit. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). It is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, so an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1512; errors.md:2426-2427

## na-11
Answer: `'ax'`, which is like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag may not work on network file systems.
Sources: fs.md:8283-8297; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200`. On Windows only the write permission can be changed, and owner, group and others are not distinguished.
Sources: fs.md:2254-2257; fs.md:2294-2296

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve CAA records.
Sources: dns.md:606-615; dns.md:1301-1307

## na-14
Answer: Port 21.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'`. It is listed under the encodings supported by default with full ICU data.
Sources: util.md:1986-1990

## na-16
Answer: `Buffer.allocUnsafe(size)` uses the internal pool when `size` is less than or equal to half of `Buffer.poolSize`. `Buffer.poolSize` defaults to 8192 bytes. `Buffer.alloc(size, fill)` never uses the pool.
Sources: buffer.md:832-838; buffer.md:1502

## na-17
Answer: `--max-old-space-size` wins. If it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`. Separately, V8 options like `--max-old-space-size` are not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1180-1182; worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because another process may change the file between the two calls. Open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated: use `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2728; fs.md:2754-2758

## na-19
Answer: By default the CLI runs `os.availableParallelism() - 1` test files at once (`--test-concurrency`). Yes, it changes: if isolation is `'none'`, the concurrency flag is ignored and concurrency is 1, with all files running in the current process. The default isolation is `'process'`.
Sources: cli.md:2283-2286; test.md:1294-1297

## na-20
Answer: No. `basename` compares the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:96-106

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB.
Sources: none (searching the index found neither term)

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL.
Sources: none (searching the index found neither term)

## na-23
Answer: NOT DOCUMENTED. The docs don't give a default value. They only say what happens at the threshold: outside cluster mode the connection is closed; in cluster mode it is routed to another worker unless `dropMaxConnection` is `true`. Since v21.0.0, setting it to 0 drops all connections (it used to mean Infinity).
Sources: net.md:612-621; net.md:629-631

## na-24
Answer: NOT DOCUMENTED. The docs only describe a browser-compatible `WebSocket` client (added in v22.5.0), plus a note that `closeAllConnections()` does not destroy sockets upgraded to WebSocket. They say nothing about building a WebSocket server with built-in modules.
Sources: http.md:4229-4236; http.md:1708-1712

## na-25
Answer: NOT DOCUMENTED. The docs give no default maximum request body size. They only mention header limits (16 KiB headers, 2000 response headers) and using `Content-Length` to limit a body.
Sources: http.md:1072-1074; http.md:401-435; cli.md:1594-1606