## na-01
Answer: By default an `EventEmitter` allows 10 listeners per event. This is not a hard cap. If you add more, Node still registers them but prints a "possible EventEmitter memory leak" warning (`MaxListenersExceededWarning`) to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. That property must be a positive number, otherwise a `RangeError` is thrown. `setMaxListeners` takes precedence over `defaultMaxListeners`.
Sources: events.md:1150-1189; process.md:628-638; process.md:685-687

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:421-424

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds) of inactivity after the last response is written; then the socket is destroyed. Setting it to 0 disables the keep-alive timeout. Changing it only affects new connections.
Sources: http.md:1919-1933; http.md:3517-3577

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with the `--max-http-header-size` CLI option, or per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764; cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You may pass only one of `cost` and `N`. It is an error when roughly `128 * N * r > maxmem`, where `maxmem` defaults to 32 MiB.
Sources: crypto.md:5155-5170

## na-07
Answer: Exit code 9 (Invalid Argument). It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default highWaterMark is 65536 (64 KiB), or 16 objects in object mode. You can change these defaults with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3456-3481

## na-09
Answer: The default is round-robin (`SCHED_RR`) on all operating systems except Windows. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles without a large performance hit. The alternative is `SCHED_NONE`, which leaves distribution to the OS. You can also set the policy with the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is effectively frozen once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
Sources: cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1512; errors.md:2418-2429

## na-11
Answer: `'ax'`, which is like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag may not work on network file systems.
Sources: fs.md:8283-8297; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2264

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It returns CAA records such as `{critical, iodef|issue}`.
Sources: dns.md:592-615; dns.md:1293-1307

## na-14
Answer: Port 21.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'`. This is listed under the encodings supported by default with full ICU data.
Sources: util.md:1986-1993

## na-16
Answer: The pool has size `Buffer.poolSize`, which defaults to 8192 bytes. `Buffer.allocUnsafe()` uses the pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). The same section words it once as "less than or equal to half" `Buffer.poolSize`. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838; buffer.md:1496-1502

## na-17
Answer: `--max-old-space-size` wins: if it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note also that V8 options such as `--max-old-space-size` are not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1148-1152; worker_threads.md:1175-1187

## na-18
Answer: It creates a race condition, because another process may change the file between the check and the `open`/`readFile`/`writeFile` call. Open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated; use `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2728; fs.md:2754-2782

## na-19
Answer: By default it runs `os.availableParallelism() - 1` test files concurrently (`--test-concurrency`). If isolation is `'none'` (`--experimental-test-isolation=none`), the flag is ignored and concurrency is 1, with all files running in the current process. The default isolation is `'process'`.
Sources: cli.md:2274-2286; test.md:1294-1297

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:69-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs give its type (integer), say connections are closed (or, in cluster mode, routed to another worker) once the threshold is reached, and say that since v21.0.0 a value of 0 drops all connections (it used to mean Infinity), but they state no default.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. The docs describe only a browser-compatible `WebSocket` client (added v22.5.0) and an `http` `'upgrade'` example where the server writes a 101 handshake and echoes the socket. They give no WebSocket server API.
Sources: http.md:4229-4236; http.md:706-808

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` options include timeouts, `maxHeaderSize` (16 KiB) and `highWaterMark`, but no limit on request body size.
Sources: http.md:3517-3577; http.md:401-435