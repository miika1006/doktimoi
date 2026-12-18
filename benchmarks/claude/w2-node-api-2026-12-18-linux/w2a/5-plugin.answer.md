## na-01
Answer: By default an event can have up to 10 listeners. It is not a hard cap: the EventEmitter still lets you add more, but prints a "possible EventEmitter memory leak" trace warning to stderr. That warning is a `MaxListenersExceededWarning` with `emitter`, `type` and `count` properties. To change the limit for one instance, use `emitter.setMaxListeners(n)`. To change it for all instances, use `events.defaultMaxListeners`, which also affects instances created earlier. `setMaxListeners` takes precedence over `defaultMaxListeners`. If the value is not a positive number, a `RangeError` is thrown.
Sources: events.md:1150-1201

## na-02
Answer: The default backlog is 511 (not 512). The OS sets the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-243

## na-04
Answer: The default `keepAliveTimeout` is 5000 ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:3548-3552; https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). It is set with `--max-http-header-size` or the `maxHeaderSize` option for each server or request. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606; http.md:3757-3764; http.md:3570-3573

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You can give `cost` or `N`, but not both. The other defaults are `blockSize` 8 and `parallelization` 1. These options are documented under `crypto.scryptSync`.
Sources: crypto.md:5242-5247; crypto.md:5130-5174

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode is different: its default is 16 objects.
Sources: stream.md:3464-3468; stream.md:3973-3976

## na-09
Answer: By default the cluster module uses round-robin (`cluster.SCHED_RR`) on every OS except Windows. The other policy, `SCHED_NONE`, leaves distribution to the operating system. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is effectively frozen once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. If you set `strict: false`, it does not throw.
Sources: util.md:1509-1515; errors.md:2426-2427

## na-11
Answer: `'ax'`, which is like `'a'` but fails if the path exists. `'ax+'` is the read-and-append version. The exclusive `'x'` flag (`O_EXCL`) might not work on network file systems.
Sources: fs.md:8289-8294; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200`.
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve `CAA` records.
Sources: dns.md:606-615; dns.md:1301-1307

## na-14
Answer: Port 21.
Sources: url.md:381-396

## na-15
Answer: `'iso-8859-2'`. This is listed under the encodings supported by default with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: The pool is used for `Buffer.allocUnsafe()` only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). The pool is also used by `Buffer.from(array)`, `Buffer.from(string)` and `Buffer.concat()`. The default `Buffer.poolSize` is 8192 bytes, and you can change it. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838; buffer.md:1502-1505

## na-17
Answer: The `--max-old-space-size` command-line argument wins: if it is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Also, V8 options like `--max-old-space-size` are not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1175-1182; worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because other processes may change the file between the check and the open. Open, read or write the file directly and handle the error if it doesn't exist. Separately, `fs.exists` is deprecated (use `fs.stat()` or `fs.access()` instead) and its callback has a non-standard boolean-only parameter.
Sources: fs.md:2728-2749; fs.md:2754-2758

## na-19
Answer: The default is `os.availableParallelism() - 1` test files at once. Yes, it changes: with `--experimental-test-isolation=none`, the `--test-concurrency` flag is ignored and concurrency is 1.
Sources: cli.md:2283-2286

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`. This is even though Windows usually treats file names case-insensitively.
Sources: path.md:94-106

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB at all.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL.
Sources: none

## na-23
Answer: NOT DOCUMENTED. `server.maxConnections` is documented only as an integer with no default. The docs say that at the threshold Node closes new connections, or in cluster mode routes them to another worker by default (unless `server.dropMaxConnection` is `true`), and emits `'drop'`.
Sources: net.md:612-621; net.md:629-631; net.md:307-317

## na-24
Answer: NOT DOCUMENTED. The docs only describe a browser-compatible `WebSocket` client, plus an HTTP `'upgrade'` event example that writes a 101 handshake by hand and echoes the socket. They do not describe a built-in WebSocket server.
Sources: http.md:4229-4236; http.md:706-808

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` options include `maxHeaderSize` (default 16 KiB) and `requestTimeout` (default 300000 ms), but no default limit on request body size. The only body-size guidance is to set `Content-Length`.
Sources: http.md:3517-3577; http.md:401-435