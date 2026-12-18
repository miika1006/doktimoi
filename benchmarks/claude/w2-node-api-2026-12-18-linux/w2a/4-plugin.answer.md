I have what I need for all 25 questions and am writing up the answers now.

## na-01
Answer: By default an event can have at most 10 listeners before Node warns. This is not a hard cap: Node still adds the extra listeners but prints a trace warning to stderr about a "possible EventEmitter memory leak". You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`, which must be a positive number or a `RangeError` is thrown. `setMaxListeners(n)` takes precedence over `defaultMaxListeners`. `--trace-warnings` shows the stack trace for the warning.
Sources: events.md:1150-1182, events.md:1194-1195

## na-02
Answer: 511 (not 512). This is the maximum length of the queue of pending connections. The actual length is decided by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1 ms.
Sources: timers.md:234-243

## na-04
Answer: 5000 ms (5 seconds) by default, through `server.keepAliveTimeout` or the `keepAliveTimeout` option of `createServer`. If new data arrives before the timeout fires, the regular inactivity timeout (`server.timeout`) is reset. A value of 0 disables the keep-alive timeout. Changing the value only affects new connections, not existing ones.
Sources: http.md:1919-1933, http.md:3548-3552, https.md:231-233

## na-05
Answer: 16384 bytes (16 KiB), set by `--max-http-header-size`. A server or request can override it with the `maxHeaderSize` option. It did change: in v13.13.0 the default went from 8 KiB to 16 KiB. The `maxHeaderSize` option of `http.createServer` was added in v13.3.0.
Sources: cli.md:1594-1606, http.md:3478-3515, http.md:3553-3556, http.md:3838-3841

## na-06
Answer: The `cost` value (alias `N`) must be a power of two greater than one. The default is 16384. You can give only one of `cost` and `N`. The other defaults are `blockSize` 8 and `parallelization` 1.
Sources: crypto.md:5242-5247, crypto.md:5159-5160

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB) for both Readable and Writable streams. Object mode is different: there the default is 16 objects. The default was raised in v22.0.0. You can read or change the defaults with `stream.getDefaultHighWaterMark()` and `stream.setDefaultHighWaterMark()`. One mismatch: the HTTP `outgoingMessage.writableHighWaterMark` page still gives 16384 as the default buffer level when there is no socket.
Sources: stream.md:3952-3980, stream.md:3597-3600, stream.md:3464-3468, http.md:3402-3405

## na-09
Answer: By default the primary process hands out connections round-robin (`cluster.SCHED_RR`), but not on every OS. Windows is the exception: there the default leaves distribution to the operating system (`SCHED_NONE`). Windows will switch to round-robin once libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is effectively fixed once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. It also throws when an argument does not match the configured `type`. With `strict: false` it does not throw. `allowPositionals` defaults to `false` when strict and `true` otherwise.
Sources: util.md:1509-1515, errors.md:2426-2427

## na-11
Answer: `'ax'`. It works like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive `x` flag (`O_EXCL`) may not work on network file systems.
Sources: fs.md:8289-8294, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2258

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve CAA records into an array of objects, for example `{critical: 0, iodef: ...}` or `{critical: 128, issue: ...}`.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: Port 21. If you set the port to the scheme's default, `url.port` becomes `''`.
Sources: url.md:381-399

## na-15
Answer: `'iso-8859-2'`. `latin2` is listed as one of its aliases, in the table of encodings supported by default with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: The pool is `Buffer.poolSize`, which defaults to 8192 bytes and can be changed. `allocUnsafe` (and `Buffer.from(array/string)` and `Buffer.concat()`) uses the pool only when `size` is less than `Buffer.poolSize >>> 1`, that is, half the pool size rounded down. Another passage on the same page says "less than or equal to half" `Buffer.poolSize`, so the two disagree on the exact boundary. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins. If it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`. Also, V8 options like `--max-old-space-size` cannot be passed through the Worker's `execArgv`.
Sources: worker_threads.md:1180-1182, worker_threads.md:1148-1150

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists()` is also deprecated in favour of `fs.stat()` or `fs.access()`, and its callback breaks the usual `err`-first convention.
Sources: fs.md:2728, fs.md:2745-2758

## na-19
Answer: By default the test runner runs `os.availableParallelism() - 1` test files at once. Yes, it changes: if `--experimental-test-isolation` is `'none'`, `--test-concurrency` is ignored and only one file runs at a time.
Sources: cli.md:2283-2286

## na-20
Answer: No. `basename` compares the suffix case-sensitively even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:97-106

## na-21
Answer: NOT DOCUMENTED. The documents never mention GraphQL or MongoDB; the only built-in database module documented is `node:sqlite`.
Sources: sqlite.md:14-19

## na-22
Answer: NOT DOCUMENTED. Kubernetes and PostgreSQL do not appear anywhere; the only built-in database module documented is `node:sqlite` (`DatabaseSync`) for SQLite.
Sources: sqlite.md:14-19, sqlite.md:83-84

## na-23
Answer: NOT DOCUMENTED. The docs give only the type (integer), what happens at the threshold (the connection is closed, or sent to another worker in cluster mode), and that since v21.0.0 a value of 0 drops all connections instead of meaning Infinity.
Sources: net.md:601-621, net.md:307-309

## na-24
Answer: NOT DOCUMENTED. There is no built-in WebSocket server API: the only `WebSocket` documented is a browser-compatible client, and the HTTP `'upgrade'` example writes a raw 101 handshake and echoes the socket without implementing the WebSocket protocol.
Sources: http.md:4229-4236, http.md:716-767

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` options list no body-size limit; the related limits it does give are `maxHeaderSize` (16384 bytes) for headers and `requestTimeout` (300000 ms) for receiving the whole request.
Sources: http.md:3517-3577