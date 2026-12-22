## na-01
Answer: By default an EventEmitter prints a warning once more than 10 listeners are added for a single event. That is not a hard cap. The emitter still accepts more listeners, but it writes a "possible EventEmitter memory leak" trace warning to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, where `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, which must be a positive number or a `RangeError` is thrown. `setMaxListeners` takes precedence over `defaultMaxListeners`.
Sources: events.md:1015-1024, events.md:1150-1171

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds). After the last response is written, the server waits that long for more data before destroying the socket. A value of 0 disables the keep-alive timeout. Changing the value only affects new connections.
Sources: http.md:1919-1933, https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can configure it with `--max-http-header-size`, or override it with the `maxHeaderSize` option on servers and requests. Yes, it changed: in v13.13.0 the default rose from 8 KiB to 16 KiB.
Sources: http.md:3757-3764, http.md:3553-3556, cli.md:1594-1606

## na-06
Answer: The `cost` (N) value must be a power of two greater than one. The default is 16384. This applies to both `crypto.scrypt` and `crypto.scryptSync`.
Sources: crypto.md:5159-5160, crypto.md:5242-5244

## na-07
Answer: Exit code 9 (Invalid Argument). It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default highWaterMark is 65536 bytes (64 KiB). Object mode streams differ: their default is 16 (objects).
Sources: stream.md:3464-3468, stream.md:3973-3976

## na-09
Answer: The default is round-robin (`cluster.SCHED_RR`) on every OS except Windows, where the OS distributes connections (`SCHED_NONE`). Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles without a large performance hit. You can set the policy with `cluster.schedulingPolicy` or with the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). It is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false`, unknown arguments do not throw.
Sources: util.md:1509-1512, errors.md:2426-2427

## na-11
Answer: `'ax'` works like `'a'` (append, create if missing) but fails if the path exists. `'ax+'` does the same with reading added.
Sources: fs.md:8286-8295

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or the promise version `dnsPromises.resolveCaa(hostname)`. Both resolve CAA records for the hostname.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: 21.
Sources: url.md:388-398

## na-15
Answer: `'iso-8859-2'` (`'latin2'` is one of its aliases). This is listed under the encodings supported by default with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe(size)` uses the internal pool when `size` is less than or equal to half of `Buffer.poolSize`. `Buffer.alloc()` never uses the pool. `Buffer.poolSize` defaults to 8192 bytes and can be modified.
Sources: buffer.md:832-838, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options such as `--max-old-space-size` are not supported in the Worker's own `execArgv`.
Sources: worker_threads.md:1175-1182, worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because other processes may change the file's state between the check and the open, read or write call. The recommended approach is to open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated; use `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2728, fs.md:2754-2758

## na-19
Answer: By default the test runner runs `os.availableParallelism() - 1` test files at once. If `--experimental-test-isolation` is set to `'none'`, the `--test-concurrency` flag is ignored and concurrency is 1, because all test files then run in the current process.
Sources: cli.md:2274-2286, test.md:1294-1297

## na-20
Answer: No. `path.basename` treats the suffix as case-sensitive even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB at all.
Sources: none (index search for graphql and mongodb returned no matches)

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL at all.
Sources: none (index search for kubernetes and postgresql returned no matches)

## na-23
Answer: NOT DOCUMENTED. The documents describe what happens when the threshold is reached: outside cluster mode the connection is closed, and in cluster mode it is routed to another worker unless `dropMaxConnection` is set. They also note that since v21.0.0 a value of 0 drops all connections, where before it was treated as `Infinity`. They do not state a default value.
Sources: net.md:601-621, net.md:623-631

## na-24
Answer: NOT DOCUMENTED. The documents only describe `WebSocket` as a browser-compatible client implementation (added v22.5.0). They also show an example where an `http` server's `'upgrade'` event writes a handshake response by hand and echoes the socket. They give no built-in WebSocket server API.
Sources: http.md:4229-4236, http.md:706-808

## na-25
Answer: NOT DOCUMENTED. The documents give the header size limit (`maxHeaderSize`, default 16 KiB) and say you can set `Content-Length` to limit a response body. They do not state a default limit on request body size.
Sources: http.md:3517-3559, http.md:401-435, http.md:3757-3764