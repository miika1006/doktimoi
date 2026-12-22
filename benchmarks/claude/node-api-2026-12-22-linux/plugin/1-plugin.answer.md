## na-01
Answer: By default, Node prints a warning once more than 10 listeners are registered for a single event. That is not a hard cap: the EventEmitter still lets you add more listeners and writes a "possible EventEmitter memory leak" warning (MaxListenersExceededWarning) to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`; `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, which must be a positive number or a RangeError is thrown. `setMaxListeners` takes precedence over `defaultMaxListeners`.
Sources: events.md:1150-1172, events.md:1015-1024, process.md:628-638, process.md:685-687

## na-02
Answer: The `backlog` defaults to 511 (not 512). The real queue length is set by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: 5000 ms (5 seconds), set by `keepAliveTimeout` / `server.keepAliveTimeout`. This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:3548-3552, http.md:1919

## na-05
Answer: 16384 bytes (16 KiB), set by `--max-http-header-size` or the `maxHeaderSize` option of `http.createServer` or `http.request`. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606, http.md:3553-3556, http.md:3838-3841

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You can give only one of `cost` and `N`. It is also an error when roughly `128 * N * r > maxmem` (`maxmem` defaults to 32 * 1024 * 1024).
Sources: crypto.md:5159-5167, crypto.md:5242-5244

## na-07
Answer: Exit code 9 (Invalid Argument). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: 65536 bytes (64 KiB). Object mode differs: its default is 16 objects. You can read and change the defaults with `stream.getDefaultHighWaterMark` and `stream.setDefaultHighWaterMark`.
Sources: stream.md:3464-3468, stream.md:3478-3481

## na-09
Answer: The default is round-robin (`SCHED_RR`) on every OS except Windows, where the default leaves distribution to the operating system (`SCHED_NONE`). You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and then an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Set `strict: false` to avoid the error.
Sources: util.md:1509-1512, errors.md:2426-2429

## na-11
Answer: `'ax'`, which is like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending.
Sources: fs.md:8286-8295, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200`. On Windows only the write permission can be changed, and the owner, group and others permissions are not distinguished.
Sources: fs.md:2254-2257, fs.md:2294-2296

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It resolves CAA records.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: Port 21.
Sources: url.md:389-394

## na-15
Answer: `'iso-8859-2'`. This is listed under the encodings supported by default with full ICU data; other build configurations may support different sets.
Sources: util.md:1979-1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the pool when `size` is less than `Buffer.poolSize >>> 1`, that is, half the pool size rounded down. Another passage says "less than or equal to half". `Buffer.poolSize` defaults to 8192 bytes. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838, buffer.md:1502

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. V8 options such as `--max-old-space-size` are also not supported in a Worker's `execArgv`.
Sources: worker_threads.md:1180-1182, worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because other processes may change the file's state between the two calls. Open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated; use `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2728, fs.md:2754-2758

## na-19
Answer: For `run()`, `concurrency` defaults to `false`, so one test file runs at a time. With `true` it runs `os.availableParallelism() - 1` files in parallel, and with a number it runs that many. The documents give no different concurrency default when isolation is off. With `isolation: 'none'`, all test files run in the current process instead of a separate child process each (the default is `'process'`), and `argv` then has no effect.
Sources: test.md:1271-1280, test.md:1294-1297, test.md:1306-1308

## na-20
Answer: No. `basename` matches the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:96-106

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The documents give no default value; they only say that when the threshold is reached, the connection is closed, or in cluster mode routed to another worker unless `server.dropMaxConnection` is true. Since v21.0.0, `0` drops all connections, where it used to mean `Infinity`.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. The documents only describe a browser-compatible `WebSocket` client (added in v22.5.0) and an HTTP `'upgrade'` event example that writes a handshake and echoes the socket; there is no built-in WebSocket server API.
Sources: http.md:4229-4236, http.md:725-767

## na-25
Answer: NOT DOCUMENTED. The documents give no default request body size limit for `http.createServer`; they only document the header limit (`maxHeaderSize`, 16 KiB) and timeouts such as `requestTimeout` (300000 ms).
Sources: http.md:3517-3577, http.md:401-435