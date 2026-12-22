## na-01
Answer: By default, an event can have up to 10 listeners before Node warns. This is not a hard limit. Node still lets you add more listeners, but it prints a "possible EventEmitter memory leak" trace warning to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. If that value is not a positive number, a `RangeError` is thrown.
Sources: events.md:1156-1161, events.md:1168-1172

## na-02
Answer: The default backlog is 511 (not 512). The actual queue length is decided by the OS through sysctl settings, such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are cut down to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: The default `server.keepAliveTimeout` is 5000 ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket. A value of 0 turns the keep-alive timeout off. Changing the value only affects new connections. `https.Server` uses the same default.
Sources: http.md:1919-1933, https.md:231-233

## na-05
Answer: The default limit is 16 KiB (16384 bytes). Yes, it changed: in v13.13.0 the default rose from 8 KiB to 16 KiB. You can change it with the `--max-http-header-size` CLI option, or per server or per request with the `maxHeaderSize` option.
Sources: http.md:3757-3764, http.md:3553-3556, cli.md:1594-1606

## na-06
Answer: `cost` must be a power of two greater than one. The default is 16384.
Sources: crypto.md:5242-5244 (scryptSync options), crypto.md:5155-5174

## na-07
Answer: Exit code 9 (Invalid Argument). It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default highWaterMark is 65536 bytes (64 KiB). In objectMode it is 16 objects. You can change the defaults with `stream.setDefaultHighWaterMark(objectMode, value)`.
Sources: stream.md:3464-3468, stream.md:3478-3481

## na-09
Answer: By default, cluster uses round-robin (`SCHED_RR`). The primary process accepts connections and spreads them across the workers. It is not the same on every OS: round-robin is the default everywhere except Windows. The other option, `SCHED_NONE`, leaves distribution to the OS, and workers accept connections directly. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is frozen once the first worker is spawned or `.setupPrimary()` is called.
Sources: cluster.md:98-109, cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that case an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false`, it does not throw.
Sources: util.md:1509-1512, errors.md:2426-2429

## na-11
Answer: `'ax'`: like `'a'` (open for appending), but it fails if the path already exists. `'ax+'` does the same for reading and appending. The exclusive flag `x` (`O_EXCL`) returns an error if the path exists, and may not work on network file systems.
Sources: fs.md:8283-8300, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It resolves CAA records, for example `[{critical: 0, iodef: ...}, {critical: 128, issue: ...}]`.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: 21. When the port is an empty string, the scheme's default applies, and for "ftp" that is 21.
Sources: url.md:388-398

## na-15
Answer: `'iso-8859-2'`. `latin2` is one of its aliases. This is listed in the table of encodings supported with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: The pool is `Buffer.poolSize`, which defaults to 8192 bytes and can be changed. `Buffer.allocUnsafe()` uses the pool only for small sizes, but the docs word the cutoff two ways:
- One passage says "less than `Buffer.poolSize >>> 1`" (the floor of half the pool size).
- Other passages say "less than or equal to half `Buffer.poolSize`".

`Buffer.alloc()` and `Buffer.allocUnsafeSlow()` never use the pool.
Sources: buffer.md:824-830, buffer.md:832-838, buffer.md:1502-1505, buffer.md:5479-5483

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Also, V8 options such as `--max-old-space-size` are not supported in the Worker's own `execArgv`.
Sources: worker_threads.md:1180-1182, worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because other processes can change the file between the check and the open, read or write call. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated; the docs point to `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2728, fs.md:2754-2758

## na-19
Answer: By default, the test runner runs up to `os.availableParallelism() - 1` test files at once. Yes, it changes: with `--experimental-test-isolation=none`, the `--test-concurrency` flag is ignored and concurrency is 1. In `run()`, `isolation: 'none'` runs all test files in the current process; the default is `'process'`.
Sources: cli.md:2283-2286, test.md:1294-1297

## na-20
Answer: No. `basename` compares the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`. This holds even though Windows itself treats file names case-insensitively.
Sources: path.md:96-106

## na-21
Answer: NOT DOCUMENTED. Neither GraphQL nor MongoDB appears anywhere in the documentation.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Neither Kubernetes nor PostgreSQL appears anywhere in the documentation.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs give no default value for `server.maxConnections`. They say that when the threshold is reached, the connection is closed (or, in cluster mode, routed to another worker unless `dropMaxConnection` is set). Since v21.0.0, a value of 0 drops all connections; before that, 0 was treated as `Infinity`.
Sources: net.md:612-621, net.md:629-631

## na-24
Answer: NOT DOCUMENTED. The docs do not describe a built-in WebSocket server. They document only a browser-compatible `WebSocket` client (added in v22.5.0). They also show an `http.Server` `'upgrade'` example that writes a "101 Web Socket Protocol Handshake" response and pipes the socket back to itself as an echo; this is a demo, not a WebSocket implementation.
Sources: http.md:4229-4236, http.md:725-767

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` options list no request-body size limit. The only size limit it documents is `maxHeaderSize`, which caps headers at 16384 bytes (16 KiB) by default.
Sources: http.md:3517-3559