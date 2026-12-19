## na-01
Answer: By default an EventEmitter prints a warning once more than 10 listeners are added for a single event. That is not a hard cap. More listeners can still be added, but Node prints a "possible EventEmitter memory leak" trace warning to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, where `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, which must be a positive number or a RangeError is thrown. A value set with `setMaxListeners` takes precedence over `defaultMaxListeners`.
Sources: events.md:1015-1024, events.md:1150-1175

## na-02
Answer: The backlog defaults to 511 (not 512). The OS sets the real queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. If you omit the delay, it defaults to 1.
Sources: timers.md:234-243

## na-04
Answer: 5000 ms (5 seconds), set by `keepAliveTimeout`. This is how long the server waits for more incoming data after it finishes writing the last response before destroying the socket.
Sources: http.md:3548-3552, https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with `--max-http-header-size`, or override it with the `maxHeaderSize` option on servers and client requests. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606, http.md:3757-3764, http.md:3553-3556

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You can specify `cost` or `N`, but not both.
Sources: crypto.md:5242-5247, crypto.md:5159-5160

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects. `stream.getDefaultHighWaterMark(objectMode)` returns these defaults.
Sources: stream.md:3464-3468, stream.md:3973-3976

## na-09
Answer: The default is round-robin: the primary process accepts connections and spreads them across workers, with some logic to avoid overloading a worker. It is not the same on every OS: round-robin is the default on all platforms except Windows. The other approach is that the primary creates the listen socket and sends it to the workers, which then accept connections directly.
Sources: cluster.md:98-115

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1515, errors.md:2426-2427

## na-11
Answer: `'ax'` is like `'a'` but fails if the path exists. `'ax+'` is the read-and-append version (like `'a+'`) that also fails if the path exists. The exclusive flag may not work on network file systems.
Sources: fs.md:8286-8295, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner). On Windows, only the write permission can be changed.
Sources: fs.md:2254-2257, fs.md:2294-2296

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve CAA records.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: Port 21. If you set the port to the scheme's default, `url.port` becomes `''`.
Sources: url.md:381-396

## na-15
Answer: `'iso-8859-2'`. `latin2` is one of its aliases in the table of encodings supported with full ICU data.
Sources: util.md:1988-1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the pre-allocated internal pool only when `size` is less than `Buffer.poolSize >>> 1`, which is the floor of half the pool size. `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc()` never uses the pool. The docs are inconsistent here: the comparison section says `Buffer.allocUnsafe(size).fill(fill)` uses the pool when size is "less than or equal to" half of `poolSize`.
Sources: buffer.md:826-830, buffer.md:832-838, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins: if it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`. V8 options such as `--max-old-space-size` are not supported in a Worker's `execArgv`.
Sources: worker_threads.md:1180-1182, worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because other processes may change the file between the check and the open. The docs recommend opening, reading or writing the file directly and handling the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()` instead), and its callback is unusual: it takes only a boolean and no `err` argument.
Sources: fs.md:2754-2758, fs.md:2728, fs.md:2745-2749

## na-19
Answer: For the CLI, the default is `os.availableParallelism() - 1` test files at a time. Yes, isolation changes it: when `--experimental-test-isolation` is `'none'`, `--test-concurrency` is ignored and concurrency is 1. For the `run()` API, `concurrency` defaults to `false`, meaning one file at a time. `true` means `os.availableParallelism() - 1`, and a number runs that many processes.
Sources: cli.md:2283-2286, test.md:1274-1280

## na-20
Answer: No. `basename` matches the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:96-106

## na-21
Answer: NOT DOCUMENTED. The words GraphQL and MongoDB do not appear anywhere in the docs.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The words Kubernetes and PostgreSQL do not appear anywhere in the docs.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs give no default value. They say that when the `maxConnections` threshold is reached, the server closes new connections, or in cluster mode routes them to another worker unless `dropMaxConnection` is `true`. Since v21.0.0, setting it to `0` drops all incoming connections; before that, `0` meant `Infinity`.
Sources: net.md:601-621, net.md:307-317

## na-24
Answer: NOT DOCUMENTED. The docs describe a browser-compatible `WebSocket` (a client) and show handling the `'upgrade'` event on an `http` server with a raw 101 handshake as an echo example, but they give no full built-in WebSocket server API. HTTP/2 can start WebSockets through the Extended CONNECT protocol by setting `enableConnectProtocol`.
Sources: http.md:4229-4236, http.md:725-767, http2.md:3731-3742

## na-25
Answer: NOT DOCUMENTED. The docs give no default request body size limit for `http.createServer`. Its documented limits cover headers (`maxHeaderSize`, 16 KiB by default) and requests per socket (`maxRequestsPerSocket`, 0 by default, meaning no limit).
Sources: http.md:3548-3559, http.md:1882-1891