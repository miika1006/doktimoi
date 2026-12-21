## na-01
Answer: The default is 10 listeners per event (`events.defaultMaxListeners`). It is not a hard cap. Node still adds more listeners, but prints a trace warning to stderr about a "possible EventEmitter memory leak". You can change the limit for one emitter with `emitter.setMaxListeners(n)`, which takes precedence over the default. You can change it for all emitters with `events.defaultMaxListeners`, and a non-positive value throws `RangeError`. The `--trace-warnings` flag shows the warning's stack trace.
Sources: events.md:1150-1182, events.md:1194-1195

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: 5000 ms (5 seconds) by default (`keepAliveTimeout` / `server.keepAliveTimeout`). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:3548-3552, https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can set it with `--max-http-header-size`, or override it per server or request with the `maxHeaderSize` option. It did change: in v13.13.0 the default rose from 8 KiB to 16 KiB.
Sources: http.md:3757-3764, http.md:3553-3556, cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`, and you may give only one of the two) must be a power of two greater than one. The default is 16384.
Sources: crypto.md:5242-5247, crypto.md:5159-5160

## na-07
Answer: Exit code `9` (Invalid Argument). It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default highWaterMark is 65536 bytes (64 KiB). Object mode differs: its default is 16. You can change these defaults with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3464-3481

## na-09
Answer: The default is round-robin (`cluster.SCHED_RR`) on every OS except Windows. Windows leaves distribution to the OS (`SCHED_NONE`) until libuv can distribute IOCP handles efficiently. The policy is frozen once the first worker is spawned or `setupPrimary()` is called. You can also set it with `NODE_CLUSTER_SCHED_POLICY` (`'rr'` or `'none'`).
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1515, errors.md:2426-2429

## na-11
Answer: `'ax'` works like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag may not work on network file systems.
Sources: fs.md:8286-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2254-2260

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)`. It returns objects such as `{critical: 0, iodef: ...}` and `{critical: 128, issue: ...}`.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: Port 21.
Sources: url.md:388-398

## na-15
Answer: `'iso-8859-2'`. This is listed under the encodings supported by default with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `allocUnsafe` uses the pool only when `size` is less than `Buffer.poolSize >>> 1` (half of `Buffer.poolSize`, rounded down). Another passage says "less than or equal to half". The documents I read do not give the default value of `Buffer.poolSize`.
Sources: buffer.md:826-838

## na-17
Answer: `--max-old-space-size` wins. If it is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options such as `--max-old-space-size` are not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1180-1182, worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because another process can change the file between the two calls. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated, and its callback has a non-standard signature (just a boolean). Use `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2728, fs.md:2745-2758

## na-19
Answer: By default, `os.availableParallelism() - 1` files run at once. Yes, it changes: if `--experimental-test-isolation` is `'none'`, `--test-concurrency` is ignored and concurrency is 1.
Sources: cli.md:2283-2286

## na-20
Answer: No. `basename` matches the suffix case-sensitively, even on Windows. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The documents give no default value. They say only that when the threshold is reached, the connection is closed, or in cluster mode routed to another worker unless `dropMaxConnection` is set. Since v21.0.0, setting it to `0` drops all connections; before that, `0` meant Infinity.
Sources: net.md:601-621, net.md:629-631

## na-24
Answer: NOT DOCUMENTED. The documents have no built-in WebSocket server. They show only a raw `'upgrade'` event example on an `http` server that writes a 101 handshake and echoes the socket, and a browser-compatible `WebSocket` client.
Sources: http.md:712-808, http.md:4229-4236

## na-25
Answer: NOT DOCUMENTED. The documents state no default request body size limit. They document related limits instead: `maxHeaderSize` (16 KiB) and `maxRequestsPerSocket` (default 0, meaning no limit).
Sources: http.md:3553-3556, http.md:1882-1891