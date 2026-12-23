## na-01
Answer: By default you can register at most 10 listeners for a single event (`events.defaultMaxListeners`). This is not a hard cap. Node still adds more listeners, but it prints a "possible EventEmitter memory leak" trace warning (`MaxListenersExceededWarning`) to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters by setting `events.defaultMaxListeners`. That value must be a positive number, otherwise a `RangeError` is thrown.
Sources: events.md:1150-1172, events.md:1194-1201, events.md:640-650

## na-02
Answer: The default backlog is 511 (not 512). The OS sets the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:416-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: 5000 ms (5 seconds), set by `server.keepAliveTimeout` or the `keepAliveTimeout` option of `http.createServer`. This is how long the server waits for more incoming data after it finishes writing the last response before it destroys the socket. If new data arrives first, the timer resets to the regular `server.timeout`.
Sources: http.md:1913-1925, http.md:3546-3552, https.md:225-233

## na-05
Answer: The default is 16 KiB. You can change it with `--max-http-header-size`, or per server or client request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764, cli.md:1594-1606

## na-07
Answer: Exit code 9, **Invalid Argument**. It means either an unknown option was specified, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384.
Sources: crypto.md:5155-5164, crypto.md:5239-5248

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 (objects). You can read the defaults with `stream.getDefaultHighWaterMark()` and change them with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3456-3481

## na-09
Answer: The default is round-robin (`SCHED_RR`). The primary process listens on the port, accepts connections and hands them to workers in turn, with some logic to avoid overloading a worker. It is not the same on every OS: round-robin is the default everywhere except Windows. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. The setting is global and effectively frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:879-892, cluster.md:90-105

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. It also throws when an argument does not match the configured `type`. If you set `strict: false`, it does not throw.
Sources: util.md:1509-1512, errors.md:2418-2427

## na-11
Answer: `'ax'`: like `'a'` (append) but fails if the path exists. `'ax+'` does the same with reading and appending.
Sources: fs.md:8281-8294

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2254-2258

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve `CAA` records, for example `[{critical: 0, iodef: 'mailto:pki@example.com'}, {critical: 128, issue: 'pki.example.com'}]`.
Sources: dns.md:611-615, dns.md:1293-1307

## na-14
Answer: Port 21.
Sources: url.md:391-398

## na-15
Answer: `'iso-8859-2'`. The docs list this among the encodings supported with full ICU data, and note that different Node.js builds support different sets of encodings.
Sources: util.md:1977-1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the shared pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). That is 4 KiB with the default pool. Another passage of the docs says "less than or equal to half". `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc()` and `Buffer.allocUnsafeSlow()` never use the pool.
Sources: buffer.md:826-838, buffer.md:867-872, buffer.md:1496-1505, buffer.md:5477-5483

## na-17
Answer: `--max-old-space-size` wins: if that command-line argument is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`. V8 options such as `--max-old-space-size` are not supported in the Worker's own `execArgv`.
Sources: worker_threads.md:1177-1182, worker_threads.md:1148-1150

## na-18
Answer: It creates a race condition, because another process may change the file between the check and the open. Open, read or write the file directly and handle the error if it does not exist.
Sources: fs.md:2754-2758

## na-19
Answer: By default up to `os.availableParallelism() - 1` test files run at once (`--test-concurrency`). Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is one. The default isolation mode is `'process'`.
Sources: cli.md:2274-2286, cli.md:1129-1141

## na-20
Answer: No. `basename` compares the suffix case-sensitively, even on Windows. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:91-106

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB anywhere.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL anywhere.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs say `server.maxConnections` is an integer and explain what happens when the limit is reached: the connection is closed, or in cluster mode it is routed to another worker unless `dropMaxConnection` is true. Since v21.0.0, setting it to `0` drops all incoming connections (before, 0 meant Infinity). No default value is given.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The docs only describe `WebSocket` as a browser-compatible implementation (a stable global since v22.4.0, also listed in http.md since v22.5.0). They do not explain how to create a WebSocket server with built-in modules.
Sources: http.md:4229-4237, globals.md:1150-1168

## na-25
Answer: NOT DOCUMENTED. The http docs give limits for header size (16 KiB) and header count (2000), and say `response.strictContentLength` checks `Content-Length` against the body size. They state no default maximum request body size for `http.createServer`.
Sources: http.md:3546-3555, http.md:1818-1826, http.md:3749-3764, http.md:2363-2376