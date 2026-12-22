I found answers for 20 of the 25 questions in the docs; the other 5 (na-21 to na-25) aren't covered there.

## na-01
Answer: By default, up to 10 listeners can be registered for one event. It is not a hard cap: Node still adds more listeners but prints a "possible EventEmitter memory leak" trace warning to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for every emitter with `events.defaultMaxListeners`. That value must be a positive number, otherwise a `RangeError` is thrown. `setMaxListeners` on an emitter takes precedence over the global default.
Sources: events.md:1150-1172

## na-02
Answer: The backlog defaults to 511 (not 512). The OS decides the real queue length through settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are cut down to an integer. The default delay is 1.
Sources: timers.md:234-243

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds) of inactivity after the last response is written; then the socket is destroyed. A value of 0 turns the timeout off. Changing it only affects new connections.
Sources: http.md:1913-1933

## na-05
Answer: The default is 16 KiB. It changed in v13.13.0, when it went from 8 KiB to 16 KiB. You can set it with `--max-http-header-size`, or override it per server or request with the `maxHeaderSize` option.
Sources: http.md:3749-3764; cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`, and only one of the two may be given) must be a power of two greater than one. The default is 16384.
Sources: crypto.md:5159-5163, 5243-5247

## na-07
Answer: Exit code 9 (Invalid Argument). It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects. `stream.getDefaultHighWaterMark(objectMode)` returns these values.
Sources: stream.md:3456-3468, 3600, 3976

## na-09
Answer: By default the primary process accepts connections and hands them to workers round-robin (`cluster.SCHED_RR`), with some logic to avoid overloading a worker. This is not the same everywhere: it is the default on every OS except Windows. The other policy, `SCHED_NONE`, leaves distribution to the OS. The policy is fixed once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
Sources: cluster.md:98-109, 885-892

## na-10
Answer: Yes, by default. `strict` defaults to `true`, which throws an error for unknown arguments or for arguments that don't match the configured `type`. Set `strict: false` to allow them. `allowPositionals` defaults to `false` when `strict` is `true`, otherwise `true`.
Sources: util.md:1509-1515

## na-11
Answer: `'ax'` works like `'a'` (append) but fails if the path already exists.
Sources: fs.md:8289

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner). On Windows, only `S_IRUSR` and `S_IWUSR` are available.
Sources: fs.md:2248-2257, 7919-7920, 7960

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)`. It covers rrtype `'CAA'`, which returns CA authorization records.
Sources: dns.md:437, 592, 1199, 1293

## na-14
Answer: Port 21. Setting a URL's port to its scheme's default makes `port` the empty string.
Sources: url.md:384-395

## na-15
Answer: `'iso-8859-2'`.
Sources: util.md:1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the pre-allocated internal pool only for small sizes, below half of `Buffer.poolSize` (`Buffer.poolSize >>> 1`, which is 4 KiB with the default). One passage says "less than or equal to half". The pool size `Buffer.poolSize` defaults to 8192 bytes. `Buffer.alloc(size, fill)` never uses the pool.
Sources: buffer.md:826-838, 868, 1496-1502, 5481

## na-17
Answer: `--max-old-space-size` wins. If it is set on the command line, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1177-1182

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it doesn't exist. The same advice applies to `fs.access()`.
Sources: fs.md:2754-2758, 1990-1994

## na-19
Answer: The default is `os.availableParallelism() - 1` test files at once, each in its own child process; `--test-concurrency` sets the limit. Yes, it changes without isolation: with `--experimental-test-isolation=none`, the flag is ignored and concurrency is 1. Files are imported into the runner process and top-level tests run one at a time.
Sources: cli.md:2274-2286; test.md:449-466

## na-20
Answer: No. `basename` compares the suffix case-sensitively, even on Windows: `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. The docs never mention GraphQL or MongoDB.
Sources: searched all files in docs/ (no matches)

## na-22
Answer: NOT DOCUMENTED. The docs never mention Kubernetes, PostgreSQL or Postgres.
Sources: searched all files in docs/ (no matches)

## na-23
Answer: NOT DOCUMENTED. The docs give no default for `server.maxConnections`. They say that once the limit is reached, new connections are closed, or in cluster mode sent to another worker unless `server.dropMaxConnection` is `true`. Since v21.0.0, a value of 0 drops all incoming connections instead of meaning Infinity.
Sources: net.md:307-309, 601-631

## na-24
Answer: NOT DOCUMENTED. The docs only describe a browser-compatible `WebSocket` client (a global since v22.0.0, stable since v22.4.0) and the HTTP `'upgrade'` event. They give no built-in WebSocket server API.
Sources: globals.md:1150-1168; http.md:706, 1637, 1708-1711, 4229-4236

## na-25
Answer: NOT DOCUMENTED. The docs give no default request body size limit for `http.createServer`. They only describe header size limits (`maxHeaderSize`, 16 KiB default) and say to use `Content-Length` to limit the response body size.
Sources: http.md:429, 3749-3764