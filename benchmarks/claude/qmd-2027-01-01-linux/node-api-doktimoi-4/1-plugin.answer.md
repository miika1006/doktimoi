## na-01
Answer: By default, a single event can have at most 10 listeners before Node warns. It is not a hard cap. The emitter still accepts more listeners, but prints a trace warning to stderr about a "possible EventEmitter memory leak". The warning's name is `MaxListenersExceededWarning`, and it carries `emitter`, `type` and `count` properties. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. A value that is not a positive number throws a `RangeError`. `setMaxListeners(n)` takes precedence over `events.defaultMaxListeners`.
Sources: events.md:1150-1182, events.md:1197-1201

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: By default it waits 5000 ms (5 seconds) for more data after writing the last response, then destroys the socket. This is `keepAliveTimeout` / `server.keepAliveTimeout`. If new data arrives before then, the regular inactivity timeout (`server.timeout`) is reset.
Sources: http.md:1913-1925, http.md:3548-3552

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with `--max-http-header-size`, or per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764, cli.md:1594-1606, http.md:3553-3557

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You may specify only one of `cost` or `N`.
Sources: crypto.md:5239-5248, crypto.md:5211-5221

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was specified, or an option that needs a value was given without one.
Sources: process.md:4352-4356

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 (objects). You can read the defaults with `stream.getDefaultHighWaterMark()` and change them with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3456-3481, stream.md:3973-3976

## na-09
Answer: The default is round-robin (`SCHED_RR`). The primary process listens, accepts connections and spreads them across workers, with some logic to avoid overloading a worker. It is not the same on every OS: Windows is the exception. The other policy, `SCHED_NONE`, leaves distribution to the operating system. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is frozen once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
Sources: cluster.md:879-896, cluster.md:90-105

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1512, errors.md:2418-2429

## na-11
Answer: `'ax'`: like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive `'x'` flag (`O_EXCL`) may not work with network file systems.
Sources: fs.md:8286-8295, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It resolves `CAA` records.
Sources: dns.md:592-615, dns.md:1293-1307

## na-14
Answer: Port 21. Setting the port to a scheme's default makes `port` an empty string.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'`. This appears in the list of encodings supported by default with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the shared pool when the size is less than `Buffer.poolSize >>> 1`, which is about half the pool (4 KiB with the default). Another section says "less than or equal to half" `Buffer.poolSize`. `Buffer.poolSize` defaults to 8192 bytes. `Buffer.alloc()` and `Buffer.allocUnsafeSlow()` never use the pool.
Sources: buffer.md:826-838, buffer.md:867-872, buffer.md:1496-1502, buffer.md:5477-5483

## na-17
Answer: `--max-old-space-size` wins: if it is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. V8 options like `--max-old-space-size` are also not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1175-1184

## na-18
Answer: It creates a race condition, because another process may change the file between the two calls. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated; the docs say to use `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2711-2728, fs.md:2754-2758

## na-19
Answer: By default, the test runner CLI runs up to `os.availableParallelism() - 1` test files at once (`--test-concurrency`). Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1. The default isolation is `'process'`, which runs each file in its own child process.
Sources: cli.md:2274-2286, cli.md:1129-1141, test.md:1294-1297

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, even though Windows usually treats file names case-insensitively. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:69-109

## na-21
Answer: NOT DOCUMENTED. Neither GraphQL nor MongoDB appears anywhere in the indexed documentation.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Neither Kubernetes nor PostgreSQL appears anywhere in the indexed documentation.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs describe `server.maxConnections` as an integer threshold but give no default. When the threshold is reached, the server closes new connections, or in cluster mode routes them to another worker unless `dropMaxConnection` is set. Since v21.0.0, setting it to 0 drops all connections; before that, 0 was treated as Infinity.
Sources: net.md:601-631, net.md:307-309

## na-24
Answer: NOT DOCUMENTED. The docs only describe a browser-compatible `WebSocket` client global (added in v22.5.0). The closest thing is an `http` example that handles the `'upgrade'` event by writing a raw 101 handshake and echoing the socket, which is not a full WebSocket server.
Sources: http.md:4229-4236, http.md:706-808, cli.md:1718-1724

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` options give no default limit on request body size. The related limits they do list are `maxHeaderSize` (default 16384), `requestTimeout` (default 300000 ms) and `headersTimeout`.
Sources: http.md:3517-3577