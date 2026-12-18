## na-01
Answer: The default is 10 listeners for any single event. It is not a hard cap. Node still lets you add more listeners, but it prints a trace warning to stderr saying a "possible EventEmitter memory leak" was detected. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. That second setting also affects emitters created before the change, and `setMaxListeners` takes precedence over it. If `events.defaultMaxListeners` is set to something other than a positive number, a `RangeError` is thrown. `--trace-warnings` shows the stack trace for the warning.
Sources: events.md:1156-1195

## na-02
Answer: The backlog defaults to 511 (not 512). The actual queue length is decided by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-243

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds) of inactivity after the last response is written; then the socket is destroyed. New incoming data resets the regular inactivity timeout (`server.timeout`). A value of 0 disables the keep-alive timeout. Changing the value only affects new connections. HTTPS servers use the same 5000 ms default.
Sources: http.md:1919-1933; https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with `--max-http-header-size`, or override it per server or per request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606; http.md:3757-3764; http.md:3553-3556

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one, and the default is 16384. Only one of `cost` and `N` may be given. It is an error when roughly `128 * N * r > maxmem`; `maxmem` defaults to 32 MiB, and `r` (block size) defaults to 8.
Sources: crypto.md:5155-5168; crypto.md:5242-5248

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects. You can read or change these defaults with `stream.getDefaultHighWaterMark` and `stream.setDefaultHighWaterMark`. Separately, an HTTP `OutgoingMessage` with no socket assigned uses 16384 as its default buffer level.
Sources: stream.md:3464-3468; stream.md:3973-3978; stream.md:3478-3481; http.md:3402-3405

## na-09
Answer: By default it uses round-robin (`cluster.SCHED_RR`), but not on every OS. Windows is the exception: it does not default to round-robin, and the docs say it will switch once libuv can distribute IOCP handles efficiently. The other policy is `SCHED_NONE`, which leaves distribution to the OS. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is effectively frozen once the first worker is spawned or `.setupPrimary()` is called.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1510-1513; errors.md:2426-2427

## na-11
Answer: `'ax'` works like `'a'` (append, creating the file if needed) but fails if the path exists. `'ax+'` does the same with reading added. On POSIX, `O_EXCL` also fails on a symbolic link even if the link's target does not exist. The exclusive flag might not work on network file systems.
Sources: fs.md:8283-8293; fs.md:8336-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner). On Windows, only the write permission can be changed, and there is no distinction between owner, group and others.
Sources: fs.md:2250-2259; fs.md:2294-2296

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` for promises. Both resolve CAA records.
Sources: dns.md:606-615; dns.md:1301-1307

## na-14
Answer: 21. When the port is the empty string, the port depends on the scheme, and for "ftp" that is 21. Setting the port to the scheme's default port makes `port` become `''`.
Sources: url.md:381-396

## na-15
Answer: `'iso-8859-2'`. This is listed among the encodings supported by default with full ICU data.
Sources: util.md:1986-1990

## na-16
Answer: `Buffer.poolSize` defaults to 8192 bytes and can be changed. `allocUnsafe` uses the pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size). One passage says "less than or equal to half", so the docs are slightly inconsistent at the boundary. `Buffer.alloc` never uses the pool.
Sources: buffer.md:824-838; buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins. If it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options such as `--max-old-space-size` are not supported in the worker's own `execArgv`.
Sources: worker_threads.md:1180-1182; worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback takes only a boolean instead of `err` first.
Sources: fs.md:2728; fs.md:2745-2758

## na-19
Answer: With the CLI, `--test-concurrency` defaults to `os.availableParallelism() - 1`. If `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1. Through the `run()` API, `concurrency` defaults to `false`, which runs one file at a time; `true` means `os.availableParallelism() - 1`.
Sources: cli.md:2283-2286; test.md:1271-1280

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB.
Sources: none (searched for graphql and mongodb; no source matched)

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL.
Sources: none (searched for kubernetes and postgresql; no source matched)

## na-23
Answer: NOT DOCUMENTED. The docs give no default value. They say that once the threshold is reached, the connection is closed (or, in cluster mode, routed to another worker unless `server.dropMaxConnection` is true). Since v21.0.0, setting it to 0 drops all connections; before that, 0 was treated as Infinity.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. The docs only describe `WebSocket` (added in v22.5.0) as "a browser-compatible implementation of `WebSocket`". They also note that `server.closeAllConnections()` does not destroy sockets upgraded to WebSocket. They give no way to build a WebSocket server.
Sources: http.md:4229-4236; http.md:1708-1711

## na-25
Answer: NOT DOCUMENTED. The docs give no default body-size limit for `http.createServer`; they only document related limits such as header size (`maxHeaderSize`, 16 KiB) and `maxRequestsPerSocket` (default 0, no limit).
Sources: http.md:3553-3556; http.md:1882-1891