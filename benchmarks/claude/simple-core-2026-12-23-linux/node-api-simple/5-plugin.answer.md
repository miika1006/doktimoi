## na-01
Answer: By default, an event can have up to 10 listeners before Node warns. It is not a hard cap. The EventEmitter still accepts more listeners, but it prints a "possible EventEmitter memory leak" trace warning (`MaxListenersExceededWarning`) to stderr. To change the limit for one emitter, use `emitter.setMaxListeners(n)`. To change it for all emitters, set `events.defaultMaxListeners`, which also affects emitters created before the change. `setMaxListeners` takes precedence over the default. A value that is not a positive number throws a `RangeError`.
Sources: events.md:1150-1172, events.md:1194-1201, process.md:631-641

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:416-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. If you leave the delay out, it defaults to 1.
Sources: timers.md:234-245

## na-04
Answer: It waits 5000 ms (5 seconds), set by `server.keepAliveTimeout`. That is how long the server waits for more incoming data after it finishes writing the last response before it destroys the socket. If new data arrives first, the regular inactivity timeout (`server.timeout`) is reset. You can also set it with the `keepAliveTimeout` option of `http.createServer`.
Sources: http.md:1913-1925, http.md:3546-3552, https.md:225-233

## na-05
Answer: The default limit is 16 KiB. It changed in v13.13.0, when the default went from 8 KiB to 16 KiB. You can change it with the `--max-http-header-size` CLI option, or override it per server or per client request with the `maxHeaderSize` option. The related count limit, `server.maxHeadersCount`, defaults to 2000 headers.
Sources: cli.md:1594-1606, http.md:3749-3764, http.md:1818-1826

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You may specify only one of `cost` and `N`.
Sources: crypto.md:5155-5164, crypto.md:5239-5248

## na-07
Answer: Exit code 9 (Invalid Argument). It means an unknown option was specified, or an option that requires a value was given without one.
Sources: process.md:4348-4356

## na-08
Answer: The default `highWaterMark` is 65536 (64 KiB). Object mode differs: its default is 16 objects. You can read and change these defaults with `stream.getDefaultHighWaterMark(objectMode)` and `stream.setDefaultHighWaterMark(objectMode, value)`.
Sources: stream.md:3456-3481

## na-09
Answer: By default it uses round-robin. The primary process accepts connections and spreads them across the workers, with some logic to avoid overloading a worker. This is the default (`SCHED_RR`) on every OS except Windows. On Windows, the documented alternative is `SCHED_NONE`, which leaves distribution to the operating system. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. The policy is set by `cluster.schedulingPolicy` and is effectively frozen once the first worker is spawned or `.setupPrimary()` is called.
Sources: cluster.md:90-105, cluster.md:879-892

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false`, unknown arguments do not throw. `allowPositionals` defaults to `false` when `strict` is `true`, and `true` otherwise.
Sources: util.md:1509-1515, errors.md:2418-2429

## na-11
Answer: `'ax'` is like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading and appending.
Sources: fs.md:8281-8294

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2262, fs.md:7918-7921

## na-13
Answer: `dns.resolveCaa()`, or `dnsPromises.resolveCaa()` in the promises API. These are the shorthand for rrtype `'CAA'`.
Sources: dns.md:432-437, dns.md:1194-1199

## na-14
Answer: Port 21. If you set the port to the scheme's default, `url.port` becomes the empty string `''`.
Sources: url.md:381-398

## na-15
Answer: `'iso-8859-2'`. `latin2` is one of its aliases, which also include `l2`, `csisolatin2` and `iso88592`. This is listed under the encodings supported with full ICU data.
Sources: util.md:1990-1991

## na-16
Answer: `Buffer.allocUnsafe()` takes memory from the pool only when `size` is less than `Buffer.poolSize >>> 1`, which is 4 KiB with the default pool. Another section says "less than or equal to half" the pool size. `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc()` and `Buffer.allocUnsafeSlow()` never use the pool.
Sources: buffer.md:826-838, buffer.md:867-872, buffer.md:1496-1505, buffer.md:5477-5483

## na-17
Answer: The command-line `--max-old-space-size` wins: it overrides `resourceLimits.maxOldGenerationSizeMb`. These limits apply only to the JS engine, not to external data such as `ArrayBuffer`s. The process may still abort if it hits a global out-of-memory situation. V8 options such as `--max-old-space-size` are not supported inside a Worker's `execArgv`.
Sources: worker_threads.md:1177-1184, worker_threads.md:1148-1150

## na-18
Answer: It creates a race condition, because another process may change the file between the two calls. The docs recommend opening, reading or writing the file directly and handling the error if it does not exist (for example, `EEXIST` when opening with `'wx'`).
Sources: fs.md:2754-2816

## na-19
Answer: By default it runs `os.availableParallelism() - 1` test files at once (`--test-concurrency`). Yes, it changes without isolation: if `--experimental-test-isolation` is `'none'`, the concurrency flag is ignored and concurrency is 1. The default isolation mode is `'process'`.
Sources: cli.md:2274-2286, cli.md:1129-1141, test.md:1294-1297

## na-20
Answer: No. `basename` matches the suffix case-sensitively, even on Windows: `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:91-106

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB anywhere.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL anywhere.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs describe `server.maxConnections` only as an integer with no default. When the limit is reached, Node closes the connection outside cluster mode, or routes it to another worker in cluster mode unless `server.dropMaxConnection` is `true`. Since v21.0.0, setting it to `0` drops all connections, where `0` used to mean Infinity.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The only WebSocket in the docs is `WebSocket` in the http docs, a browser-compatible client implementation added in v22.5.0. The docs say nothing about building a WebSocket server.
Sources: http.md:4229-4236

## na-25
Answer: NOT DOCUMENTED. The docs give no default request body size limit for `http.createServer`. The related limits they give are a 16 KiB header-size limit and a 2000-header count limit, and they describe `Content-Length` handling with `ERR_HTTP_CONTENT_LENGTH_MISMATCH`.
Sources: http.md:3546-3555, http.md:3749-3764, http.md:1818-1826, http.md:426-435