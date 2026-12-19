Below are the answers to all 25 questions, using only the supplied docs. Six were not documented: na-21, na-22, na-23 and na-25 have no answer in the docs, and na-24 and na-14 are partial.

## na-01
Answer: By default an `EventEmitter` prints a warning once more than 10 listeners are added for a single event. It is not a hard cap: the extra listeners are still added, and Node writes a "possible EventEmitter memory leak" trace warning (`MaxListenersExceededWarning`) to stderr. You can change the limit per emitter with `emitter.setMaxListeners(n)`, where `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, which throws a `RangeError` if the value is not a positive number. `setMaxListeners` takes precedence over `defaultMaxListeners`.
Sources: events.md:1015-1024, events.md:1156-1201

## na-02
Answer: 511 (not 512). The OS determines the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: 5000 ms (5 seconds), set by `keepAliveTimeout` / `server.keepAliveTimeout`. This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:3548-3552, https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with the `--max-http-header-size` CLI option, or per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default maximum went from 8 KiB to 16 KiB.
Sources: http.md:3757-3764, http.md:3553-3556, cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`; specify only one of the two) must be a power of two greater than one. The default is 16384.
Sources: crypto.md:5242-5247, crypto.md:5159-5160

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4363

## na-08
Answer: The default is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects. `stream.getDefaultHighWaterMark(objectMode)` returns these values.
Sources: stream.md:3464-3468, stream.md:3973-3978

## na-09
Answer: The default is round-robin (`cluster.SCHED_RR`) on every OS except Windows. On Windows the distribution is left to the operating system, until libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared argument throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1512, errors.md:2426-2429

## na-11
Answer: `'ax'` ("Like `'a'` but fails if the path exists"). For reading as well as appending, use `'ax+'`. The exclusive flag (`O_EXCL`) might not work on network file systems.
Sources: fs.md:8286-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200`.
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: Port 21. The docs do not say this in so many words: their `url.port` table maps the "ftp" scheme to 21, and says that when the port value is empty, the port depends on the scheme.
Sources: url.md:381-405

## na-15
Answer: `'iso-8859-2'`. `latin2` is listed among its aliases, under the encodings supported with full ICU data.
Sources: util.md:1988-1991

## na-16
Answer: The pool is used only when `size` is less than `Buffer.poolSize >>> 1`, i.e. half the pool size rounded down. `Buffer.poolSize` defaults to 8192 bytes, and you can change it. `Buffer.alloc(size, fill)` never uses the pool, but `Buffer.allocUnsafe(size).fill(fill)` does when the size is under the limit. Note that one passage words this as "less than or equal to half".
Sources: buffer.md:826-838, buffer.md:1502-1505

## na-17
Answer: The command-line `--max-old-space-size` wins, because it overrides `resourceLimits.maxOldGenerationSizeMb`. Note also that V8 options such as `--max-old-space-size` cannot be passed through the Worker's `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1180-1189

## na-18
Answer: Checking first creates a race condition, because another process may change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback takes a single boolean, unlike other Node callbacks.
Sources: fs.md:2728, fs.md:2745-2749, fs.md:2754-2758

## na-19
Answer: The default is `os.availableParallelism() - 1` test files at once, which you can set with `--test-concurrency`. Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1.
Sources: cli.md:2283-2286

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`. This holds even though Windows treats the two names as the same file.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The docs do not mention GraphQL or MongoDB anywhere.
Sources: none (index-wide searches for "GraphQL" and "MongoDB" found nothing)

## na-22
Answer: NOT DOCUMENTED. The docs do not mention Kubernetes or PostgreSQL. The only deployment-related text is Corepack's offline workflow (run `corepack pack` while preparing a deploy image) and an HTTP note about servers deployed without a reverse proxy.
Sources: corepack.md:92-100, http.md:1839-1849

## na-23
Answer: NOT DOCUMENTED. The docs describe `server.maxConnections` as an integer threshold but give no default value. When the threshold is reached, Node closes the connection, or in cluster mode routes it to another worker unless `dropMaxConnection` is set. Since v21.0.0, setting it to 0 drops all connections; before that, 0 was treated as `Infinity`.
Sources: net.md:601-621, net.md:629-631

## na-24
Answer: NOT DOCUMENTED. The docs give no built-in WebSocket server API. `http` exposes a browser-compatible `WebSocket`, which is a client. The only server-side material is an `'upgrade'` example that writes a 101 handshake by hand and echoes the socket. HTTP/2's `enableConnectProtocol` setting enables Extended CONNECT, which can bootstrap protocols such as WebSockets.
Sources: http.md:4229-4236, http.md:725-767, http2.md:3731-3763

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` options list no request body size limit. What the docs do give are related limits: `maxHeaderSize` (16 KiB), `requestTimeout` (300000 ms), `headersTimeout` (60000 ms) and `maxRequestsPerSocket` (0, meaning no limit).
Sources: http.md:3517-3577, http.md:1882-1891