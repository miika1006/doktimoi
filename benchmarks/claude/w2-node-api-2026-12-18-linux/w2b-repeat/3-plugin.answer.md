## na-01
Answer: By default an `EventEmitter` prints a warning once more than 10 listeners are added for a single event. This is not a hard cap. Node still adds the extra listeners, but it writes a "possible EventEmitter memory leak" trace warning to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, where `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, which must be a positive number or a `RangeError` is thrown. A value set with `setMaxListeners` takes precedence over `defaultMaxListeners`.
Sources: events.md:1150-1189, events.md:1015-1024

## na-02
Answer: 511 (not 512). The OS sets the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:409-426

## na-03
Answer: If `delay` is larger than `2147483647` or less than `1`, it is set to `1`. Non-integer delays are truncated to an integer. The default delay is `1`.
Sources: timers.md:234-248

## na-04
Answer: 5000 ms (5 seconds) by default (`server.keepAliveTimeout`, or the `keepAliveTimeout` option of `http.createServer`). A value of `0` disables the keep-alive timeout. Changing the value only affects new connections.
Sources: http.md:1913-1933, http.md:3548-3552

## na-05
Answer: The default is 16 KiB (16384 bytes). It can be set with `--max-http-header-size` or overridden per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606, http.md:3749-3764, http.md:3553-3556

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is `16384`. Only one of `cost` and `N` may be given.
Sources: crypto.md:5242-5247, crypto.md:5172-5174

## na-07
Answer: Exit code `9` (Invalid Argument). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default is `65536` bytes (64 KiB). Object mode differs: its default is `16` (objects). The default was raised in v22.0.0. You can read the default with `stream.getDefaultHighWaterMark(objectMode)` and change it with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3464-3481, stream.md:3952-3980

## na-09
Answer: The default is round-robin (`cluster.SCHED_RR`) on all operating systems except Windows. On Windows the default leaves distribution to the OS. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles without a large performance hit. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1515, errors.md:2426-2429

## na-11
Answer: `'ax'`: like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading plus appending. The exclusive flag may not work on network file systems.
Sources: fs.md:8286-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200`. On Windows only the write permission can be changed, and owner, group and others are not distinguished.
Sources: fs.md:2254-2260, fs.md:2294-2296

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It returns an array of CAA record objects. The same records are available with `dns.resolve(hostname, 'CAA')`.
Sources: dns.md:606-615, dns.md:1301-1307, dns.md:421-448

## na-14
Answer: 21.
Sources: url.md:388-399

## na-15
Answer: `'iso-8859-2'`. The table lists it under encodings supported by default with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe()` slices memory from the pre-allocated pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, 4 KiB with the default). The pool size (`Buffer.poolSize`) defaults to `8192` bytes and can be changed. `Buffer.alloc()` never uses the pool. Note that a nearby passage on `alloc` vs `allocUnsafe().fill()` says "less than or equal to half", which does not match the "less than" rule above.
Sources: buffer.md:826-838, buffer.md:867-872, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Also, V8 options such as `--max-old-space-size` are not supported in the Worker's own `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1180-1182

## na-18
Answer: It creates a race condition, because other processes can change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated, and its callback breaks the usual `(err, …)` convention. Use `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2728, fs.md:2745-2758

## na-19
Answer: With the CLI, `--test-concurrency` defaults to `os.availableParallelism() - 1` test files at once. Yes, isolation changes it: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is one. In the programmatic `run()` API, `concurrency` defaults to `false` (one file at a time), and `true` means `os.availableParallelism() - 1`.
Sources: cli.md:2283-2286, test.md:1271-1297

## na-20
Answer: No. `basename` matches the suffix case-sensitively even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The documents describe `server.maxConnections` (an integer) and what happens at the threshold: the connection is closed, or in cluster mode routed to another worker unless `dropMaxConnection` is set. Since v21.0.0 a value of `0` drops all connections, where before it meant `Infinity`. No default value is given.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The documents only describe a browser-compatible `WebSocket` (a client, added in v22.5.0), an HTTP `'upgrade'` event example that writes a 101 handshake by hand and echoes the socket, and HTTP/2 Extended CONNECT (`enableConnectProtocol`) for bootstrapping protocols such as WebSockets. None of this is a built-in WebSocket server.
Sources: http.md:4229-4237, http.md:716-767, http2.md:3731-3763

## na-25
Answer: NOT DOCUMENTED. The documents give no default request-body size limit for `http.createServer`. They only document related limits: `maxHeaderSize` (16 KiB) and `maxRequestsPerSocket` (0, meaning no limit).
Sources: http.md:3517-3559, http.md:1882-1891