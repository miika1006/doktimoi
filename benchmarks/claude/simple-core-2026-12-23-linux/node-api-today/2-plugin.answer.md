## na-01
Answer: The default is 10 listeners per event. It is not a hard cap. Node still lets you add more listeners, but it prints a trace warning to stderr about a "possible EventEmitter memory leak". The warning is a `MaxListenersExceededWarning` with `emitter`, `type` and `count` properties. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, which takes precedence. You can change it for all emitters with `events.defaultMaxListeners`, which also affects emitters created before the change. Setting it to a value that is not a positive number throws a `RangeError`.
Sources: events.md:1150-1201

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:402-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are cut down to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds) of inactivity after the last response is written; then the socket is destroyed. New data before the timeout resets the regular inactivity timeout (`server.timeout`). A value of 0 turns the keep-alive timeout off. A changed value only applies to new connections. `https.Server` uses the same 5000 ms default.
Sources: http.md:1913-1933; https.md:225-233

## na-05
Answer: The default is 16 KiB (16384 bytes), set by `--max-http-header-size`. `http.createServer` can override it with its `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606; http.md:3553-3556

## na-06
Answer: `cost` (N) must be a power of two greater than one. The default is 16384. This applies to both `crypto.scrypt` and `crypto.scryptSync`.
Sources: crypto.md:5155-5160; crypto.md:5242-5244

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default highWaterMark is 65536 bytes (64 KiB). Object mode differs: its default is 16. You can change these defaults with `stream.setDefaultHighWaterMark(objectMode, value)`.
Sources: stream.md:3456-3481

## na-09
Answer: The default policy is round-robin (`cluster.SCHED_RR`) on every OS except Windows. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles without a large performance cost. `SCHED_NONE` leaves distribution to the OS. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is effectively fixed once the first worker is spawned or `.setupPrimary()` is called, whichever comes first.
Sources: cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Strict mode also throws when an argument does not match its configured `type`. With `strict: false` it does not throw.
Sources: util.md:1494-1512; errors.md:2418-2429

## na-11
Answer: `'ax'` (like `'a'` but fails if the path exists). `'ax+'` does the same for reading and appending. The exclusive `'x'` flag (`O_EXCL`) may not work on network file systems.
Sources: fs.md:8281-8300; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2248-2264

## na-13
Answer: `dns.resolveCaa(hostname, callback)` returns CAA records. The promise version is `dnsPromises.resolveCaa(hostname)`. Each record is an object, for example `{critical: 0, iodef: ...}` or `{critical: 128, issue: ...}`.
Sources: dns.md:592-615; dns.md:1293-1307

## na-14
Answer: Port 21. If you set the port to the scheme's default, `port` becomes an empty string.
Sources: url.md:370-401

## na-15
Answer: `'iso-8859-2'`. This is in the table of encodings supported by default with full ICU data.
Sources: util.md:1986-1993

## na-16
Answer: `Buffer.allocUnsafe` uses the pre-allocated internal pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). `Buffer.from(array)`, `Buffer.from(string)` and `Buffer.concat()` follow the same rule. The text comparing `allocUnsafe(size).fill()` with `Buffer.alloc` says "less than or equal to half", so the docs differ slightly on the exact boundary. `Buffer.alloc(size, fill)` never uses the pool. `Buffer.poolSize` defaults to 8192 bytes.
Sources: buffer.md:826-838; buffer.md:1496-1502

## na-17
Answer: The command-line `--max-old-space-size` wins. It overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`. Separately, V8 options such as `--max-old-space-size` are not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1148-1152; worker_threads.md:1175-1189

## na-18
Answer: It creates a race condition, because other processes can change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`). Its callback takes a single boolean instead of the usual `err` first argument.
Sources: fs.md:2711-2760

## na-19
Answer: By default the CLI runs up to `os.availableParallelism() - 1` test files at once (`--test-concurrency`). Yes, it changes: if isolation is set to `'none'`, the flag is ignored and concurrency is one. The default isolation is `'process'`, which runs each file in its own child process; `'none'` runs all files in the current process.
Sources: cli.md:2274-2286; test.md:1294-1297

## na-20
Answer: No. `basename` treats the suffix as case-sensitive even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:69-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB at all.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL at all.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs give `server.maxConnections` as an integer with no default. When the threshold is reached, Node closes the connection, or in cluster mode routes it to another worker unless `server.dropMaxConnection` is `true`. Since v21.0.0, a value of 0 drops all incoming connections; before that, 0 meant Infinity.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The docs only describe a browser-compatible `WebSocket` (added v22.5.0) and an HTTP `'upgrade'` event example. That example writes a 101 handshake and echoes the raw socket; it is not a WebSocket server API.
Sources: http.md:4229-4236; http.md:706-808

## na-25
Answer: NOT DOCUMENTED. The docs give no default body size limit for `http.createServer`. They only document header limits (`maxHeaderSize` 16 KiB, `maxHeadersCount` 2000) and `Content-Length` mismatch handling.
Sources: http.md:3517-3556; http.md:1818-1826; http.md:401-435