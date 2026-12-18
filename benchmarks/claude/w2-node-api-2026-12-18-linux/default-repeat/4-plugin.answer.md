## na-01
Answer: By default you can register up to 10 listeners for a single event. It is not a hard cap. Node still adds more listeners, but prints a "possible EventEmitter memory leak" trace warning to stderr (a `MaxListenersExceededWarning`). You can change the limit for one emitter with `emitter.setMaxListeners(n)`, which takes precedence. You can change it for all emitters with `events.defaultMaxListeners`; that change also affects emitters created earlier, and a value that is not a positive number throws a `RangeError`.
Sources: events.md:1156-1201

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:409-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: The default is 5000 ms (5 seconds) of inactivity after the server finishes writing the last response; then the socket is destroyed. New data resets the regular inactivity timeout (`server.timeout`). A value of 0 turns the keep-alive timeout off. Changing the value only affects new connections.
Sources: http.md:1913-1933; http.md:3548-3552; https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). It changed in v13.13.0, when the default rose from 8 KiB to 16 KiB. You can set it with `--max-http-header-size`, or override it per server or client request with the `maxHeaderSize` option. Servers have supported that option since v13.3.0.
Sources: cli.md:1594-1606; http.md:3757-3764; http.md:3553-3556; http.md:3511-3513

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You can give only one of `cost` and `N`.
Sources: crypto.md:5150-5165; crypto.md:5242-5247

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default `highWaterMark` is 65536 (64 KiB). Object mode differs: its default is 16 (objects). You can change the defaults with `stream.setDefaultHighWaterMark(objectMode, value)`.
Sources: stream.md:3464-3481

## na-09
Answer: By default it uses round-robin (`cluster.SCHED_RR`), but not on every OS. Round-robin is the default everywhere except Windows. Windows will switch to it once libuv can distribute IOCP handles efficiently. The other policy, `SCHED_NONE`, leaves distribution to the OS. You can also set the policy with `NODE_CLUSTER_SCHED_POLICY` (`'rr'` or `'none'`). The setting is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false`, no error is thrown.
Sources: util.md:1509-1515; errors.md:2426-2429

## na-11
Answer: `'ax'` works like `'a'` (append) but fails if the path exists. `'ax+'` does the same for read-and-append. The exclusive flag `x` (`O_EXCL`) might not work on network file systems.
Sources: fs.md:8286-8297; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)`. Both resolve CAA records, e.g. `[{critical: 0, iodef: ...}, {critical: 128, issue: ...}]`.
Sources: dns.md:606-615; dns.md:1301-1307

## na-14
Answer: Port 21.
Sources: url.md:388-397

## na-15
Answer: It resolves to `'iso-8859-2'`. This is listed under the encodings supported by default with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe(size)` uses the pool when `size` is less than or equal to half of `Buffer.poolSize`. One passage puts it as "less than `Buffer.poolSize >>> 1`" instead. `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc()` and `allocUnsafeSlow()` never use the pool.
Sources: buffer.md:826-838; buffer.md:1502-1505; buffer.md:5479-5483

## na-17
Answer: `--max-old-space-size` wins. If it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`. V8 options like `--max-old-space-size` are not supported in a Worker's `execArgv`.
Sources: worker_threads.md:1148-1152; worker_threads.md:1180-1182

## na-18
Answer: It creates a race condition, because other processes may change the file between the check and the open, read or write. Open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated; use `fs.stat()` or `fs.access()` instead. Its callback is non-standard too, with a single boolean and no `err` argument.
Sources: fs.md:2728; fs.md:2745-2758

## na-19
Answer: By default it runs `os.availableParallelism() - 1` test files at once. If `--experimental-test-isolation` is `'none'`, `--test-concurrency` is ignored and concurrency is 1.
Sources: cli.md:2283-2286

## na-20
Answer: No. The suffix match is case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`, even though Windows treats file names case-insensitively.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents never mention GraphQL or MongoDB.
Sources: none (searched the full index; no matches)

## na-22
Answer: NOT DOCUMENTED. The documents never mention Kubernetes or PostgreSQL.
Sources: none (searched the full index; no matches)

## na-23
Answer: NOT DOCUMENTED. The docs describe what happens when the `server.maxConnections` threshold is reached: the connection is closed, or in cluster mode routed to another worker unless `dropMaxConnection` is set. They give no default value.
Sources: net.md:612-631; net.md:307-317

## na-24
Answer: NOT DOCUMENTED. The docs list a browser-compatible `WebSocket` (a client) and show an HTTP `'upgrade'` example that writes a raw 101 handshake and echoes the socket. HTTP/2 also has an Extended CONNECT setting (`enableConnectProtocol`) that can bootstrap protocols such as WebSockets. None of this gives a recipe for a full WebSocket server.
Sources: http.md:4229-4236; http.md:716-767; http2.md:3731-3763

## na-25
Answer: NOT DOCUMENTED. The docs give header limits (`maxHeaderSize`, 16 KiB by default) and `maxRequestsPerSocket` (default 0, no limit), but no default limit on request body size.
Sources: http.md:3478-3559; http.md:1882-1891; http.md:3757-3764