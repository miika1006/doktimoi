## na-01
Answer: By default you can register up to 10 listeners for a single event. It is not a hard cap. Node still lets you add more listeners, but it prints a trace warning to stderr about a "possible EventEmitter memory leak". You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. `setMaxListeners` takes precedence over `defaultMaxListeners`. Setting `defaultMaxListeners` to a value that is not a positive number throws a `RangeError`.
Sources: events.md:1156-1182

## na-02
Answer: The backlog defaults to 511 (not 512). The actual queue length is decided by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-243

## na-04
Answer: It waits 5000 ms (5 seconds) by default, set by `keepAliveTimeout` / `server.keepAliveTimeout`. This is how long the server waits for more incoming data after it finishes writing the last response before it destroys the socket.
Sources: http.md:3548-3552; https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with `--max-http-header-size`, or per server or request with the `maxHeaderSize` option. It did change: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3757-3764; http.md:3553-3556; cli.md:1606

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You may specify only one of `cost` and `N`.
Sources: crypto.md:5242-5247

## na-07
Answer: Exit code 9 (Invalid Argument). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: there the default is 16 objects. `stream.getDefaultHighWaterMark(objectMode)` returns these defaults.
Sources: stream.md:3464-3468; stream.md:3973-3976

## na-09
Answer: By default it uses round-robin (`cluster.SCHED_RR`), but not on every OS. Round-robin is the default everywhere except Windows, where scheduling is left to the operating system (`SCHED_NONE`). You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1512; errors.md:2426-2427

## na-11
Answer: Use `'ax'`, which works like `'a'` (append) but fails if the path exists. `'ax+'` does the same for read-and-append. On POSIX, the exclusive flag also returns an error if the path is a symbolic link, even one pointing to a path that doesn't exist. It may not work on network file systems.
Sources: fs.md:8286-8295; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2258

## na-13
Answer: Use `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` for the promise version. It returns an array of objects such as `{critical: 0, iodef: ...}`.
Sources: dns.md:606-615; dns.md:1301-1307

## na-14
Answer: Port 21.
Sources: url.md:381-398

## na-15
Answer: `'iso-8859-2'`. This alias is listed under the encodings supported with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe(size)` uses the pool only when `size` is less than `Buffer.poolSize >>> 1`, that is, half the pool size rounded down. `Buffer.poolSize` defaults to 8192 bytes, and you can change it.
Sources: buffer.md:826-830; buffer.md:1502-1505

## na-17
Answer: The `--max-old-space-size` command-line argument wins. It overrides `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1180-1182

## na-18
Answer: It creates a race condition, because other processes can change the file's state between the check and the `open`/`readFile`/`writeFile` call. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated, and its callback is unusual: it takes a single boolean instead of an `err` first argument.
Sources: fs.md:2728; fs.md:2745-2758

## na-19
Answer: By default it runs `os.availableParallelism() - 1` test files at once (set with `--test-concurrency`). Yes, that changes without isolation: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1.
Sources: cli.md:2283-2286

## na-20
Answer: No. `basename` compares the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`. This holds even though Windows itself treats file names case-insensitively.
Sources: path.md:96-106

## na-21
Answer: NOT DOCUMENTED. The documents never mention GraphQL or MongoDB.
Sources: none (search found no matches for graphql or mongodb)

## na-22
Answer: NOT DOCUMENTED. The documents never mention Kubernetes or PostgreSQL.
Sources: none (search found no matches for kubernetes or postgresql)

## na-23
Answer: NOT DOCUMENTED. The `server.maxConnections` section gives no default. It says that at the threshold, connections are closed outside cluster mode and routed to another worker in cluster mode (unless `dropMaxConnection` is set). Since v21.0.0, a value of 0 drops all connections; before that, 0 meant Infinity.
Sources: net.md:612-621

## na-24
Answer: NOT DOCUMENTED. The built-in `WebSocket` is described only as a browser-compatible client implementation (added in v22.5.0). The only server-side material is an `http` server `'upgrade'` event example that writes a 101 handshake by hand and echoes the socket; it is not a full WebSocket server.
Sources: http.md:4236; http.md:725-767

## na-25
Answer: NOT DOCUMENTED. The documents give no default request body size limit for `http.createServer`. They only document header limits (`maxHeaderSize`, 16 KiB by default) and say you can limit the response body size with `Content-Length`.
Sources: http.md:3553-3556; http.md:401-435