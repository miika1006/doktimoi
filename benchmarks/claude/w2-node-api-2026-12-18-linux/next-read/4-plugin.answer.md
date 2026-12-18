## na-01
Answer: By default an event can have up to 10 listeners. It is not a hard cap: you can still add more, but Node writes a "possible EventEmitter memory leak" trace warning to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. The emitter-level setting takes precedence. Setting `defaultMaxListeners` to anything other than a positive number throws a `RangeError`. The `--trace-warnings` flag shows the stack trace for the warning.
Sources: events.md:1150-1182, events.md:1194-1195

## na-02
Answer: The backlog defaults to 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: It waits 5000 ms (5 seconds) by default (`server.keepAliveTimeout`, also the `keepAliveTimeout` option of `http.createServer`). The timer starts after the last response is written, and new incoming data resets the regular inactivity timeout. A value of 0 turns the keep-alive timeout off. Changing the value only affects new connections, not existing ones.
Sources: http.md:1913-1933, http.md:3548-3552, https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with the `--max-http-header-size` CLI option, or override it per server or request with the `maxHeaderSize` option. It did change: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764, http.md:3553-3556, cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`; you may only give one of the two) must be a power of two greater than one. The default is 16384. Other defaults: `blockSize` 8, `parallelization` 1.
Sources: crypto.md:5242-5247 (the `scryptSync` options; `crypto.scrypt` is at crypto.md:5172-5174)

## na-07
Answer: Exit code 9, **Invalid Argument**. It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode is different: its default is 16 objects. `stream.getDefaultHighWaterMark(objectMode)` returns the current default.
Sources: stream.md:3464-3468, stream.md:3973-3976

## na-09
Answer: The default is round-robin (`cluster.SCHED_RR`) on every OS except Windows. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently; the docs name no Windows default, but the only other policy is `SCHED_NONE` (leave it to the OS). You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). It is effectively frozen once the first worker is spawned or `.setupPrimary()` is called, whichever comes first.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. An error is also thrown when a value doesn't match its configured `type`. With `strict: false` it does not throw.
Sources: util.md:1509-1515, errors.md:2426-2427

## na-11
Answer: `'ax'`, which is like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive `x` flag (`O_EXCL`) might not work on network file systems.
Sources: fs.md:8286-8295, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` for promises. It resolves `CAA` records, for example `[{critical: 0, iodef: 'mailto:pki@example.com'}, …]`.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: 21.
Sources: url.md:388-398

## na-15
Answer: `'iso-8859-2'`. `'latin2'` is one of its aliases in the table of encodings supported by default with full ICU data.
Sources: util.md:1988-1991

## na-16
Answer: `Buffer.allocUnsafe(size)` uses the pre-allocated pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). The docs elsewhere say "less than or equal to half". `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins: if it is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that you cannot pass V8 options like `--max-old-space-size` to a worker through `execArgv`.
Sources: worker_threads.md:1180-1182, worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it doesn't exist. `fs.exists()` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback is unusual: it gets only one boolean and no `err` parameter.
Sources: fs.md:2728, fs.md:2745-2758

## na-19
Answer: By default it runs `os.availableParallelism() - 1` test files at once (`--test-concurrency`). Yes, isolation changes this: if `--experimental-test-isolation` is set to `'none'`, the flag is ignored and concurrency is 1.
Sources: cli.md:2274-2286

## na-20
Answer: No. `basename` matches the suffix case-sensitively, even on Windows: `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. The documents never mention GraphQL or MongoDB; the built-in HTTP client is `http.request()`.
Sources: http.md:401-435, http.md:3803-3861 (search for GraphQL/MongoDB found nothing)

## na-22
Answer: NOT DOCUMENTED. The documents never mention Kubernetes deployment or PostgreSQL.
Sources: none (search for Kubernetes/PostgreSQL found nothing)

## na-23
Answer: NOT DOCUMENTED. `server.maxConnections` is described only as an integer threshold with no default. Outside cluster mode, Node closes connections past the threshold. In cluster mode, it routes them to another worker by default, or closes them if `server.dropMaxConnection` is `true`. When the threshold is reached, the server emits a `'drop'` event.
Sources: net.md:612-621, net.md:629-631, net.md:307-317

## na-24
Answer: NOT DOCUMENTED. The documents give no built-in WebSocket server API. They describe a browser-compatible `WebSocket` (added in v22.5.0), and an example that handles the HTTP server `'upgrade'` event by writing a raw 101 handshake on the socket. That example is an echo demo, not a full WebSocket server. HTTP/2's Extended CONNECT Protocol (`enableConnectProtocol`) can bootstrap protocols such as WebSockets.
Sources: http.md:4229-4236, http.md:712-808, http2.md:3731-3774

## na-25
Answer: NOT DOCUMENTED. The documents give no default request-body size limit for `http.createServer`. The limit they document is on headers: `maxHeaderSize` (default 16384 bytes). They also say to set a `Content-Length` header to limit the response body size.
Sources: http.md:3517-3559, http.md:401-435