## na-01
Answer: By default an EventEmitter prints a warning once more than 10 listeners are added for a single event. This is not a hard cap. Node still adds the extra listeners, but it writes a "possible EventEmitter memory leak" trace warning (`MaxListenersExceededWarning`) to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`; `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, which throws a `RangeError` if the value is not a positive number. `setMaxListeners` on an instance takes precedence over `defaultMaxListeners`.
Sources: events.md:1015-1024, events.md:1156-1201

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds). That is how long the server waits for more incoming data after it finishes writing the last response before destroying the socket. A value of 0 turns the keep-alive timeout off. A change applies only to new connections. `https.Server` has the same 5000 ms default.
Sources: http.md:1919-1933, https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can configure it with `--max-http-header-size`, and servers and client requests can override it with the `maxHeaderSize` option; `http.maxHeaderSize` is the read-only value. It did change: v13.13.0 raised the default from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606, http.md:3757-3764, http.md:3838-3841

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You can give only one of `cost` and `N`. It is also an error when approximately `128 * N * r > maxmem`, where `maxmem` defaults to `32 * 1024 * 1024`. `scryptSync` has the same rule and default.
Sources: crypto.md:5155-5168, crypto.md:5242-5244

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects. `stream.getDefaultHighWaterMark(objectMode)` returns these defaults.
Sources: stream.md:3464-3468, stream.md:3973-3981

## na-09
Answer: By default it uses round-robin (`SCHED_RR`). The primary process accepts connections and spreads them across the workers, with some built-in logic to avoid overloading a worker. This is the default on every OS except Windows. On Windows the default is `SCHED_NONE`, where the OS handles distribution: the primary creates the listen socket and the workers accept connections directly. The docs say Windows will switch to round-robin once libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The policy is fixed once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:98-109, cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an unknown argument throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Strict mode also throws when an argument does not match the `type` declared in `options`. Set `strict: false` to stop these errors.
Sources: util.md:1509-1512, errors.md:2426-2429

## na-11
Answer: `'ax'`, which works like `'a'` (append) but fails if the path exists. `'ax+'` is the read-and-append version. The exclusive `x` flag (`O_EXCL`) may not work on network file systems.
Sources: fs.md:8283-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve CAA records.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: 21. If you set the port to the scheme's default, `url.port` becomes an empty string.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'`. The label `'latin2'` is listed as one of its aliases.
Sources: util.md:1988-1991

## na-16
Answer: `Buffer.allocUnsafe(size)` uses the pre-allocated internal pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). A nearby passage says "less than or equal to half". `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins. If it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`. Separately, V8 options such as `--max-old-space-size` are not supported in the Worker's own `execArgv`.
Sources: worker_threads.md:1175-1185, worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because other processes may change the file between the check and the `open`/`readFile`/`writeFile` call. Open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated, so use `fs.stat()` or `fs.access()` instead. Its callback takes only one boolean argument, unlike the usual Node `err`-first callbacks.
Sources: fs.md:2754-2760, fs.md:2728, fs.md:2734-2749

## na-19
Answer: By default the test runner CLI runs `os.availableParallelism() - 1` test files at once; `--test-concurrency` sets the maximum. Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is one.
Sources: cli.md:2283-2286

## na-20
Answer: No. `basename` compares the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`. This holds even though Windows usually treats file names case-insensitively.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. A search found no mention of GraphQL or MongoDB in the documents.
Sources: none

## na-22
Answer: NOT DOCUMENTED. A search found no mention of Kubernetes or PostgreSQL in the documents.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs describe what happens when connections reach `server.maxConnections`: outside cluster mode the connection is closed; in cluster mode it is routed to another worker unless `dropMaxConnection` is set. They also say that since v21.0.0 a value of 0 drops all connections (it used to mean Infinity). They give no default value.
Sources: net.md:612-621

## na-24
Answer: NOT DOCUMENTED. The `node:http` docs only mention a browser-compatible `WebSocket` (added in v22.5.0). No built-in WebSocket server API is described.
Sources: http.md:4236

## na-25
Answer: NOT DOCUMENTED. The docs give header limits (`maxHeaderSize` defaults to 16 KiB, and `request.maxHeadersCount` defaults to 2000 for client requests). They describe no default limit on request body size for `http.createServer`.
Sources: http.md:3757-3764, http.md:1072-1074