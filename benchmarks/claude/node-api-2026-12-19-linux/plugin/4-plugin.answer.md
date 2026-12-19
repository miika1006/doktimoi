I have all the evidence I need; here are the answers.

## na-01
Answer: The default is 10 listeners per event (`events.defaultMaxListeners`). It is not a hard limit. The emitter still accepts more listeners, but it prints a "possible EventEmitter memory leak" warning (`MaxListenersExceededWarning`) to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, which takes precedence over the default; `Infinity` or `0` means unlimited. Changing `events.defaultMaxListeners` affects all emitters, including ones created earlier. A value that is not a positive number throws a `RangeError`.
Sources: events.md:1150-1173; events.md:1015-1024; process.md:631-641

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the real queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: 5000 ms (5 seconds) by default (`keepAliveTimeout` / `server.keepAliveTimeout`). This is how long the server waits for more incoming data after finishing the last response before it destroys the socket.
Sources: http.md:3548-3552; https.md:231-233

## na-05
Answer: 16 KiB (16384 bytes). You can change it with `--max-http-header-size`, or per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764; http.md:3553-3559; cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You can specify `cost` or `N`, but not both. This applies to both `scrypt` and `scryptSync`.
Sources: crypto.md:5130-5165; crypto.md:5242-5247

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: 65536 bytes (64 KiB). Object mode is different: the default is 16 (objects). You can read or change these defaults with `stream.getDefaultHighWaterMark` and `stream.setDefaultHighWaterMark`.
Sources: stream.md:3464-3481

## na-09
Answer: Round-robin (`cluster.SCHED_RR`) is the default on every OS except Windows. Windows will switch to it once libuv can distribute IOCP handles efficiently. The other option is `SCHED_NONE`, which leaves distribution to the OS. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` env var (`'rr'` or `'none'`). The setting is frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1515; errors.md:2426-2429

## na-11
Answer: `'ax'`, which is like `'a'` but fails if the path exists. There is also `'ax+'` for reading and appending. On POSIX the exclusive flag (`O_EXCL`) also fails on symlinks, and it might not work on network file systems.
Sources: fs.md:8286-8297; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2254-2260

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` for promises. It returns CAA records such as `{critical: 0, iodef: ...}`.
Sources: dns.md:606-615; dns.md:1301-1307

## na-14
Answer: 21. If you set the port to the scheme's default, `port` becomes an empty string.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'`. This is listed under encodings supported with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: The pool is used by `Buffer.allocUnsafe()`, `Buffer.from(array)`, `Buffer.from(string)` and `Buffer.concat()` only when the size is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). The `allocUnsafe` section also says "less than or equal to half". `Buffer.alloc()` never uses the pool. `Buffer.poolSize` defaults to 8192 bytes and can be changed.
Sources: buffer.md:826-838; buffer.md:1502-1505

## na-17
Answer: The `--max-old-space-size` command-line argument wins: it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options like `--max-old-space-size` are not supported in the Worker's own `execArgv`.
Sources: worker_threads.md:1175-1185; worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition: another process can change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it doesn't exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback takes a single boolean instead of the usual `err` first argument.
Sources: fs.md:2728; fs.md:2745-2758

## na-19
Answer: By default it runs `os.availableParallelism() - 1` files at once. If `--experimental-test-isolation` is `'none'`, the `--test-concurrency` flag is ignored and concurrency is 1.
Sources: cli.md:2283-2286

## na-20
Answer: No. `basename` matches the suffix case-sensitively even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The terms GraphQL and MongoDB do not appear anywhere in the documents.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The terms Kubernetes and PostgreSQL do not appear anywhere in the documents.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs give no default value. They do say that when the threshold is reached, Node closes the connection (outside cluster mode) or routes it to another worker (in cluster mode, unless `dropMaxConnection` is true) and emits `'drop'`. Since v21.0.0, setting it to `0` drops all connections; before that, `0` meant Infinity.
Sources: net.md:601-631; net.md:307-317

## na-24
Answer: NOT DOCUMENTED. The docs describe a browser-compatible `WebSocket` client, an `http` `'upgrade'` example that writes a raw 101 handshake and echoes the socket, and the HTTP/2 Extended CONNECT setting (`enableConnectProtocol`) for tunnelling protocols such as WebSockets. None of these is a built-in WebSocket server API.
Sources: http.md:4229-4236; http.md:716-808; http2.md:3729-3748

## na-25
Answer: NOT DOCUMENTED. The docs describe limits on headers (`maxHeaderSize` 16 KiB, `maxHeadersCount` 2000) and requests per socket (`maxRequestsPerSocket`), but no default limit on request body size.
Sources: http.md:3553-3559; http.md:1072-1074; http.md:1882-1891