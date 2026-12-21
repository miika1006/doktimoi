## na-01
Answer: The default is 10 listeners for any single event. It is not a hard cap: Node still adds more listeners but prints a "possible EventEmitter memory leak" trace warning to stderr. You can change the limit per emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. A non-positive value throws a `RangeError`, and `setMaxListeners(n)` takes precedence over `defaultMaxListeners`.
Sources: events.md:1150-1182

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:402-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: 5000 ms (5 seconds) by default (`keepAliveTimeout`). This is the time of inactivity after the last response is written before the socket is destroyed.
Sources: http.md:3548-3552; https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with `--max-http-header-size` or the per-server/per-request `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default rose from 8 KiB to 16 KiB.
Sources: http.md:3749-3764; http.md:3553-3556; cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`, and only one of the two may be given) must be a power of two greater than one. The default is 16384.
Sources: crypto.md:5242-5247; crypto.md:5159-5160

## na-07
Answer: Exit code 9 (Invalid Argument). It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: 65536 bytes (64 KiB) by default. Object mode differs: its default is 16 (objects).
Sources: stream.md:3464-3468; stream.md:3973-3977

## na-09
Answer: Round-robin (`cluster.SCHED_RR`) is the default on every OS except Windows, where distribution is left to the OS (`SCHED_NONE`). Windows will switch to round-robin once libuv can distribute IOCP handles without a large performance hit. The policy can also be set with `NODE_CLUSTER_SCHED_POLICY` (`'rr'` or `'none'`). It is fixed once the first worker spawns or `setupPrimary()` is called.
Sources: cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1494-1512; errors.md:2426-2427

## na-11
Answer: `'ax'` is like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag may not work on network file systems.
Sources: fs.md:8286-8295; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200`. On Windows only the write permission can be changed, and owner, group and others are not distinguished.
Sources: fs.md:2254-2257; fs.md:2294-2296

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API.
Sources: dns.md:606-615; dns.md:1301-1307

## na-14
Answer: 21.
Sources: url.md:388-398

## na-15
Answer: `'iso-8859-2'`. This is listed in the table of encodings supported with full ICU data.
Sources: util.md:1986-1993

## na-16
Answer: `allocUnsafe` uses the pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838; buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins. If the command-line flag is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options like `--max-old-space-size` are not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1180-1182; worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because another process may change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated, and its callback is inconsistent with other Node callbacks (a single boolean, no `err`). Use `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2728; fs.md:2745-2758

## na-19
Answer: The test runner CLI defaults to `os.availableParallelism() - 1` concurrent test files. Yes, it changes: if `--experimental-test-isolation` is `'none'`, the `--test-concurrency` flag is ignored and concurrency is 1. Separately, the `run()` API's `concurrency` option defaults to `false`, which runs one file at a time.
Sources: cli.md:2283-2286; test.md:1272-1279

## na-20
Answer: No. The suffix match is case-sensitive: `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB at all.
Sources: none (index search for "graphql" and "mongodb" found no source)

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL.
Sources: none (index search for "kubernetes" and "postgresql" found no source)

## na-23
Answer: NOT DOCUMENTED. The documents give no default value. They say that when the threshold is reached, the connection is closed outside cluster mode, or sent to another worker in cluster mode unless `server.dropMaxConnection` is `true`. They also say that since v21.0.0, setting it to `0` drops all connections (it used to mean Infinity).
Sources: net.md:601-631; net.md:307-310

## na-24
Answer: NOT DOCUMENTED. The documents show no built-in WebSocket server. They describe only a browser-compatible `WebSocket` client (added in v22.5.0), an `http` `'upgrade'` example that writes a 101 handshake by hand and echoes the raw socket, and HTTP/2 Extended CONNECT (`enableConnectProtocol`) for bootstrapping protocols such as WebSockets.
Sources: http.md:4229-4236; http.md:706-808; http2.md:3729-3763

## na-25
Answer: NOT DOCUMENTED. The documents give no default request body size limit. They document header limits (`maxHeaderSize`, 16 KiB by default) and say that `Content-Length` limits the response body size.
Sources: http.md:3517-3559; http.md:401-435