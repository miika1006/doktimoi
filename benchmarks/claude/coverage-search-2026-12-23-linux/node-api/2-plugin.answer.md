## na-01
Answer: By default, a single event can have up to 10 listeners. It is not a hard cap. The EventEmitter still accepts more listeners, but it prints a "possible EventEmitter memory leak" trace warning (`MaxListenersExceededWarning`) to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. A non-positive value throws a `RangeError`. `setMaxListeners` takes precedence over `defaultMaxListeners`.
Sources: events.md:1150-1173, events.md:1194-1201, process.md:631-641

## na-02
Answer: The `backlog` defaults to 511 (not 512). The actual queue length is set by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:416-426

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: The default `keepAliveTimeout` is 5000 ms (5 seconds) of inactivity after the server finishes writing the last response. After that the socket is destroyed.
Sources: http.md:3546-3552, https.md:225-233

## na-05
Answer: The default is 16 KiB. You can configure it with `--max-http-header-size`, or per server or request with the `maxHeaderSize` option. It changed in v13.13.0, when the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764, cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You may specify only one of `cost` and `N`.
Sources: crypto.md:5155-5164, crypto.md:5239-5248

## na-07
Answer: Exit code 9 (Invalid Argument). It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default highWaterMark is 65536 bytes (64 KiB). In object mode it is 16 (objects). You can change the defaults with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3456-3481

## na-09
Answer: By default it uses round-robin (`cluster.SCHED_RR`) on all operating systems except Windows. On Windows the operating system distributes connections (`SCHED_NONE`). Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. The policy is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:879-892

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument that is not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1515, errors.md:2418-2429

## na-11
Answer: `'ax'` is like `'a'` (append) but fails if the path exists. `'ax+'` is the read-and-append version.
Sources: fs.md:8281-8295

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200`.
Sources: fs.md:2254-2262

## na-13
Answer: `dns.resolveCaa(hostname, callback)` returns CAA records. The promise version is `dnsPromises.resolveCaa(hostname)`.
Sources: dns.md:611-615, dns.md:1293-1307

## na-14
Answer: 21. If you set the port to the protocol's default, the `port` value becomes an empty string.
Sources: url.md:370-398

## na-15
Answer: `'iso-8859-2'`. This is listed under encodings supported by default with full ICU data.
Sources: util.md:1990-1991

## na-16
Answer: `Buffer.allocUnsafe()` takes memory from the shared pool when `size` is less than `Buffer.poolSize >>> 1`, which is 4 KiB with the default pool size. Another passage says "less than or equal to half" of `Buffer.poolSize`. `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc()` and `allocUnsafeSlow()` never use the pool.
Sources: buffer.md:826-838, buffer.md:867-872, buffer.md:1496-1505, buffer.md:5477-5483

## na-17
Answer: `--max-old-space-size` wins. If the command-line argument is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1177-1182

## na-18
Answer: It creates a race condition, because other processes can change the file between the two calls. Instead, open, read or write the file directly and handle the error if the file does not exist.
Sources: fs.md:2754-2758

## na-19
Answer: By default it runs `os.availableParallelism() - 1` test files at once (`--test-concurrency`). If `--experimental-test-isolation` is set to `'none'`, the flag is ignored and concurrency is 1.
Sources: cli.md:2274-2286

## na-20
Answer: No. `basename` matches the suffix case-sensitively, even on Windows. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB anywhere.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL; the only built-in database module that turned up is `node:sqlite`.
Sources: sqlite.md:377-386

## na-23
Answer: NOT DOCUMENTED. The documentation describes `server.maxConnections` as an integer threshold but gives no default. It says that when the threshold is reached, the connection is closed (or routed to another worker in cluster mode), and that since v21.0.0 a value of `0` drops all connections, where it used to mean Infinity.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. The documents have no built-in WebSocket server. Since v22.5.0 there is a browser-compatible `WebSocket` client global, which `--no-experimental-websocket` turns off. There is also an `http` `'upgrade'` event example that writes a raw 101 handshake and echoes the socket, but it does not implement a WebSocket server.
Sources: http.md:4229-4236, http.md:725-787, cli.md:1718-1724

## na-25
Answer: NOT DOCUMENTED. The documents give no default limit on request body size for `http.createServer`. They document only header limits: `maxHeaderSize` defaults to 16 KiB and `maxHeadersCount` to 2000.
Sources: http.md:3546-3555, http.md:3749-3764, http.md:1818-1826