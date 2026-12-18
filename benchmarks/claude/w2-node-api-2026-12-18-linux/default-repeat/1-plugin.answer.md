## na-01
Answer: By default you can register up to 10 listeners for any single event. It is not a hard cap. Node still lets you add more listeners, but it prints a "possible EventEmitter memory leak" trace warning to stderr. The warning's name is `MaxListenersExceededWarning`, and it carries `emitter`, `type` and `count` properties. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. `setMaxListeners` takes precedence over `events.defaultMaxListeners`. If `defaultMaxListeners` is set to a value that is not a positive number, a `RangeError` is thrown.
Sources: events.md:1156-1201

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: The default `keepAliveTimeout` is 5000 ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:3548-3552; https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with the `--max-http-header-size` CLI option, or with the `maxHeaderSize` option for individual servers and requests. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3757-3764, 3553-3556; cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You may specify only one of `cost` and `N`.
Sources: crypto.md:5242-5247 (same text for crypto.scrypt at crypto.md:5159-5160)

## na-07
Answer: Exit code 9 (Invalid Argument). It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 (objects).
Sources: stream.md:3464-3468, 3973-3976

## na-09
Answer: The default is round-robin (`SCHED_RR`) on every OS except Windows, so no, it is not the same everywhere. The alternative, `SCHED_NONE`, leaves distribution to the operating system. The docs say Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles without a large performance hit. You can set the policy with `cluster.schedulingPolicy` or with the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is frozen once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Strict mode also throws when a value does not match its configured `type`. With `strict: false`, unknown options do not throw. `allowPositionals` defaults to `false` when strict and `true` otherwise.
Sources: util.md:1509-1515; errors.md:2426-2427

## na-11
Answer: `'ax'`: like `'a'` (append) but it fails if the path exists. `'ax+'` does the same for reading plus appending. The exclusive `x` flag (`O_EXCL`) may not work on network file systems.
Sources: fs.md:8286-8297, 8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200`.
Sources: fs.md:2254-2260

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)`. It returns an array of objects such as `{critical: 0, iodef: ...}` or `{critical: 128, issue: ...}`.
Sources: dns.md:606-615, 1301-1307

## na-14
Answer: 21.
Sources: url.md:388-398

## na-15
Answer: `'iso-8859-2'`. `latin2` is one of its aliases in the table of encodings supported by default with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the shared pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). One sentence in the same section says "less than or equal to half". `Buffer.poolSize` defaults to 8192 bytes, and you can change it. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838, 1502-1505

## na-17
Answer: `--max-old-space-size` wins: when it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options such as `--max-old-space-size` are not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1148-1152, 1175-1182

## na-18
Answer: It creates a race condition, because another process may change the file between the check and the open/read/write. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback takes a non-standard single boolean.
Sources: fs.md:2728, 2744-2758

## na-19
Answer: By default it runs `os.availableParallelism() - 1` test files at once. Yes, it changes: if `--experimental-test-isolation` is `'none'`, `--test-concurrency` is ignored and concurrency is 1.
Sources: cli.md:2283-2286

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`, even though Windows usually treats file names case-insensitively.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. A search for GraphQL and MongoDB found no mention of either in the documentation.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Neither Kubernetes nor PostgreSQL appears in the docs; the only built-in database module documented is `node:sqlite` (`DatabaseSync`), which is for SQLite.
Sources: sqlite.md:14-19, 83-84

## na-23
Answer: NOT DOCUMENTED. The docs give the type ({integer}) and say what happens at the threshold: without cluster mode the connection is closed; in cluster mode it is routed to another worker unless `dropMaxConnection` is set. They also say that since v21.0.0, setting it to 0 drops all connections (it used to mean Infinity). No default value is stated.
Sources: net.md:601-621, 629-631

## na-24
Answer: NOT DOCUMENTED. The docs only describe a browser-compatible `WebSocket` client (added v22.5.0) and the HTTP `'upgrade'` event, with an example that writes a raw 101 handshake. HTTP/2's extended CONNECT protocol (`enableConnectProtocol`) can be used to tunnel protocols such as WebSockets. None of these is a documented built-in WebSocket server.
Sources: http.md:4229-4236, 706-767; http2.md:3731-3740

## na-25
Answer: NOT DOCUMENTED. The docs give limits for headers (`maxHeaderSize`, default 16 KiB) and timeouts, but no default limit on request body size.
Sources: http.md:3517-3559, 401-435