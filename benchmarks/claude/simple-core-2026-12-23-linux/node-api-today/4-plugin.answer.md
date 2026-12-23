## na-01
Answer: By default, an event can have up to 10 listeners. This is not a hard cap. If you add more, the EventEmitter still accepts them but prints a trace warning to stderr about a "possible EventEmitter memory leak". The warning's name is `MaxListenersExceededWarning`, and it carries `emitter`, `type` and `count` properties. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. Setting `events.defaultMaxListeners` to anything other than a positive number throws a `RangeError`. If both are set, `setMaxListeners(n)` takes precedence.
Sources: events.md:1150-1182, events.md:1197-1201

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: The default `server.keepAliveTimeout` is 5000 ms (5 seconds) of inactivity after the last response is written; then the socket is destroyed. If new data arrives before then, the regular `server.timeout` is reset. A value of 0 turns the keep-alive timeout off. Changing the value only affects new connections. HTTPS uses the same 5000 ms default.
Sources: http.md:1919-1933, https.md:231-233

## na-05
Answer: The default limit is 16 KiB (16384 bytes). You can change it with the `--max-http-header-size` CLI option, or per server or per client request with the `maxHeaderSize` option. It did change: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764, cli.md:1594-1606, http.md:3517-3577

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one, and the default is 16384. Only one of `cost` and `N` may be given. Related limits: it is an error when roughly `128 * N * r > maxmem`, and `maxmem` defaults to 32 * 1024 * 1024. `crypto.scryptSync` has the same rules.
Sources: crypto.md:5155-5167, crypto.md:5242-5244

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects. You can change these defaults with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3464-3468, stream.md:3478-3481

## na-09
Answer: The default is round-robin (`SCHED_RR`) on every OS except Windows. On Windows the default is `SCHED_NONE`, which leaves distribution to the OS. You can also set the policy with the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is effectively frozen once the first worker spawns or `.setupPrimary()` is called.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Arguments that don't match their configured `type` also throw. With `strict: false`, no error is thrown.
Sources: util.md:1509-1512, errors.md:2426-2429

## na-11
Answer: `'ax'` works like `'a'` (append, create if missing) but fails if the path exists. `'ax+'` does the same with reading added. The exclusive `x` flag corresponds to `O_EXCL` and may not work on network file systems.
Sources: fs.md:8283-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2264

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It returns CAA (certification authority authorization) records.
Sources: dns.md:611-615, dns.md:1301-1307

## na-14
Answer: Port 21. If you set the port to the scheme's default, `port` becomes an empty string.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'`. It is listed among the encodings supported by default with full ICU data; supported encodings vary by build configuration.
Sources: util.md:1979-2011

## na-16
Answer: `Buffer.allocUnsafe()` uses the pre-allocated internal pool only when `size` is less than `Buffer.poolSize >>> 1`, i.e. half the pool size rounded down. The pool size `Buffer.poolSize` defaults to 8192 bytes. The documents phrase the condition slightly differently in one place: `allocUnsafe(size).fill()` uses the pool when size is less than or equal to half of `poolSize`. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838, buffer.md:1502

## na-17
Answer: `--max-old-space-size` wins: if that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Separately, V8 options like `--max-old-space-size` cannot be passed through the Worker's `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1175-1185

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it doesn't exist. `fs.exists` is deprecated; use `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2728, fs.md:2754-2782

## na-19
Answer: By default it runs `os.availableParallelism() - 1` test files at once; `--test-concurrency` sets this maximum. If isolation is `'none'` (`--experimental-test-isolation=none`), that flag is ignored and concurrency is 1, with all files running in the current process. The default isolation is `'process'`.
Sources: cli.md:2274-2286, test.md:1294-1297

## na-20
Answer: No. `basename` compares the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`. This holds even though Windows usually treats file names case-insensitively.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. Neither GraphQL nor MongoDB appears anywhere in the documents.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Neither Kubernetes nor PostgreSQL appears anywhere in the documents.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The documents describe `server.maxConnections` as an integer threshold but give no default. When it is reached, the connection is closed, or in cluster mode routed to another worker unless `dropMaxConnection` is true. Since v21.0.0, a value of 0 drops all connections; before that, 0 meant Infinity.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. The documents only describe a browser-compatible `WebSocket` client (added v22.5.0). The closest material is an `'upgrade'` event example where an `http` server hand-writes a 101 "Web Socket Protocol Handshake" response and echoes the socket.
Sources: http.md:4229-4236, http.md:769-808

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` options include no request body size limit. They do include `maxHeaderSize` (16384 bytes), `requestTimeout` (300000 ms) and `headersTimeout` (60000 ms).
Sources: http.md:3517-3577