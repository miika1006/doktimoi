## na-01
Answer: The default is 10 listeners for any single event (`events.defaultMaxListeners`). It is not a hard cap: the emitter still accepts more listeners but prints a "possible EventEmitter memory leak" trace warning (`MaxListenersExceededWarning`) to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. The per-emitter setting takes precedence over the default. A value that is not a positive number throws a `RangeError`.
Sources: events.md:1150-1172, process.md:631-641

## na-02
Answer: The backlog defaults to 511 (not 512). The actual queue length is decided by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:416-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds). This is how long the server waits for more data after it finishes writing the last response before it destroys the socket. If new data arrives first, the regular inactivity timeout (`server.timeout`) is reset. You can also set it with the `keepAliveTimeout` option of `http.createServer`.
Sources: http.md:1913-1925, http.md:3546-3555

## na-05
Answer: The default is 16 KiB. Yes, it changed: in v13.13.0 it went from 8 KiB to 16 KiB. You can change it with the `--max-http-header-size` CLI option, or per server or request with the `maxHeaderSize` option. Separately, `server.maxHeadersCount` limits the number of headers and defaults to 2000.
Sources: cli.md:1594-1606, http.md:3749-3764, http.md:1818-1826

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You can specify only one of `cost` and `N`.
Sources: crypto.md:5155-5164

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4348-4356

## na-08
Answer: Yes, object mode differs. The default highWaterMark is 65536 (64 KiB), or 16 (objects) in object mode. You can change the defaults with `stream.setDefaultHighWaterMark(objectMode, value)`. Some fs streams set their own defaults: `fs.createReadStream` uses 64 * 1024 and `fs.createWriteStream` uses 16384.
Sources: stream.md:3456-3481, fs.md:2535-2549, fs.md:2664-2677

## na-09
Answer: By default it uses round-robin (`cluster.SCHED_RR`). The primary process accepts connections and spreads them across the workers, with some built-in logic to avoid overloading a worker. It is not the same on every OS: round-robin is the default everywhere except Windows. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles without a large performance cost. The other policy is `SCHED_NONE`: the primary sends the listen socket to the workers, which accept connections directly. In practice this tends to spread load unevenly. The policy is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:879-892, cluster.md:90-116

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument that is not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1508-1516, errors.md:2418-2429

## na-11
Answer: Use `'ax'`, which is like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading and appending.
Sources: fs.md:8281-8300

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2262

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It resolves `CAA` records.
Sources: dns.md:611-615, dns.md:1293-1307

## na-14
Answer: 21.
Sources: url.md:389-399

## na-15
Answer: `'iso-8859-2'`. This is from the table of encodings supported with full ICU data; which encodings are available depends on the build configuration.
Sources: util.md:1977-1991

## na-16
Answer: The pool is used for `Buffer.allocUnsafe()` (and for `Buffer.from(array)`, `Buffer.from(string)` and `Buffer.concat()`) when `size` is less than `Buffer.poolSize >>> 1`, which is half the pool size, or 4 KiB at the default. The docs disagree slightly here: elsewhere they say "less than or equal to half". `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc()` and `Buffer.allocUnsafeSlow()` never use the pool.
Sources: buffer.md:826-838, buffer.md:867-872, buffer.md:1496-1505, buffer.md:5477-5483

## na-17
Answer: The command-line `--max-old-space-size` wins: if it is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options such as `--max-old-space-size` are not supported in a Worker's `execArgv`.
Sources: worker_threads.md:1143-1150, worker_threads.md:1177-1184

## na-18
Answer: It creates a race condition, because another process may change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist.
Sources: fs.md:2754-2770

## na-19
Answer: By default it runs `os.availableParallelism() - 1` test files at once, and you can change this with `--test-concurrency`. Yes, it changes if isolation is off: with `--experimental-test-isolation=none`, `--test-concurrency` is ignored and concurrency is 1. The default isolation mode is `'process'`.
Sources: cli.md:2274-2286, cli.md:1129-1141

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`. This holds even though Windows treats the two names as the same file.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB at all.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL at all.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs list `server.maxConnections` as an integer with no default. Once the threshold is reached, new connections are dropped and a `'drop'` event is emitted. Outside cluster mode the connection is closed; in cluster mode it is routed to another worker unless `dropMaxConnection` is set. Since v21.0.0, a value of 0 drops all connections (it used to mean Infinity).
Sources: net.md:299-309, net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The docs only describe `WebSocket` as a browser-compatible implementation, available as a global (stable, can be disabled with `--no-experimental-websocket`) and listed under `http`; they show no way to create a WebSocket server.
Sources: http.md:4229-4237, globals.md:1150-1168

## na-25
Answer: NOT DOCUMENTED. The HTTP docs give limits for header size (16 KiB) and header count (2000), and a note about using `Content-Length` and `strictContentLength`, but no default maximum request body size.
Sources: http.md:426-435, http.md:3749-3764, http.md:1818-1826