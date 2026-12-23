## na-01
Answer: By default you can register up to 10 listeners for any single event (`events.defaultMaxListeners`). It is not a hard limit. The `EventEmitter` still lets you add more listeners, but it prints a trace warning to stderr about a "possible EventEmitter memory leak". The warning's name is `MaxListenersExceededWarning`. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. Setting `events.defaultMaxListeners` to anything other than a positive number throws a `RangeError`. If you set both, `setMaxListeners(n)` takes precedence.
Sources: events.md:1150-1172, events.md:1194-1201

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:416-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: The default `server.keepAliveTimeout` is 5000 ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket. If new data arrives before then, the regular inactivity timeout (`server.timeout`) is reset instead. You can set it with the `keepAliveTimeout` option of `http.createServer`.
Sources: http.md:1913-1925, http.md:3546-3555

## na-05
Answer: The default is 16 KiB. It changed in v13.13.0, when the maximum default size of HTTP headers went from 8 KiB to 16 KiB. Earlier, in v11.4.0/v10.15.0, the `http_parser` maximum header size was set to 8 KiB. You can change the limit with the `--max-http-header-size` CLI option, or per server or request with the `maxHeaderSize` option. If more header data arrives than allowed, parsing aborts with `HPE_HEADER_OVERFLOW`.
Sources: cli.md:1594-1606, http.md:3749-3764, errors.md:3287-3304

## na-06
Answer: `cost` (alias `N`; only one of the two may be given) must be a power of two greater than one. The default is 16384.
Sources: crypto.md:5155-5164, crypto.md:5239-5248

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4348-4356

## na-08
Answer: The default highWaterMark is 65536 bytes (64 KiB). Object mode differs: its default is 16 (objects). `stream.getDefaultHighWaterMark()` returns these defaults, and `stream.setDefaultHighWaterMark()` changes them.
Sources: stream.md:3456-3481

## na-09
Answer: The default is round-robin (`SCHED_RR`). The primary process listens on the port, accepts connections and spreads them across workers, with some logic to avoid overloading a worker. It is not the same on every OS: round-robin is the default everywhere except Windows. The other method lets the primary create the listen socket and send it to workers, which accept connections directly. In practice that method tends to distribute load very unevenly. The docs say Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently.
Sources: cluster.md:90-115, cluster.md:879-892

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an unknown argument throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Setting `strict: false` turns this off.
Sources: util.md:1495-1512, errors.md:2418-2429

## na-11
Answer: `'ax'` works like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading and appending.
Sources: fs.md:8281-8300

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2262

## na-13
Answer: `dns.resolveCaa(hostname, callback)` resolves CAA (certification authority authorization) records.
Sources: dns.md:611-615

## na-14
Answer: Port 21.
Sources: url.md:391-399

## na-15
Answer: `'latin2'` is an alias for `'iso-8859-2'`. This is listed in the table of encodings supported by default with full ICU data.
Sources: util.md:1990-1991

## na-16
Answer: `Buffer.allocUnsafe()` slices memory from the shared pool only when the size is less than `Buffer.poolSize >>> 1`, which is half the pool size, so 4 KiB by default. Another passage says "less than or equal to half". The default `Buffer.poolSize` is 8192 bytes, and you can change it. `Buffer.alloc()` and `Buffer.allocUnsafeSlow()` never use the pool.
Sources: buffer.md:826-838, buffer.md:1496-1505, buffer.md:867-872, buffer.md:5477-5483

## na-17
Answer: The `--max-old-space-size` command-line argument wins. It overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1177-1184

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the `open`, `readFile` or `writeFile` call. Instead, open, read or write the file directly and handle the error if it doesn't exist (for example, `EEXIST` when using `'wx'`).
Sources: fs.md:2754-2816

## na-19
Answer: By default, `os.availableParallelism() - 1` files run at once (set with `--test-concurrency`). Yes, it changes: if `--experimental-test-isolation` is `'none'`, the concurrency flag is ignored and concurrency is one. The default isolation mode is `'process'`.
Sources: cli.md:2274-2286, cli.md:1129-1141

## na-20
Answer: No. `basename` compares the suffix case-sensitively even on Windows: `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:91-109

## na-21
Answer: NOT DOCUMENTED. The documentation has no mention of GraphQL or MongoDB clients.
Sources: none (index search for graphql and mongodb found no source)

## na-22
Answer: NOT DOCUMENTED. The documentation has no mention of Kubernetes deployment or PostgreSQL.
Sources: none (index search for kubernetes and postgresql found no source)

## na-23
Answer: NOT DOCUMENTED. The `server.maxConnections` section gives no default value. It only says what happens when the threshold is reached (the connection is closed, or in cluster mode routed to another worker unless `dropMaxConnection` is set), and that since v21.0.0 a value of `0` drops all connections, where it used to mean `Infinity`.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. The documentation describes `WebSocket` only as a browser-compatible implementation. Its only server-side material is the `http.Server` `'upgrade'` event, with an example that writes a 101 handshake by hand and echoes the raw socket. It does not cover a full WebSocket server API.
Sources: http.md:4229-4236, globals.md:1150-1168, http.md:725-743, http.md:1637-1662

## na-25
Answer: NOT DOCUMENTED. The HTTP documentation gives limits on headers (`maxHeaderSize` 16 KiB, `maxHeadersCount` 2000) and on requests per socket, but no default maximum request body size for `http.createServer`.
Sources: http.md:1818-1826, http.md:1876-1891, http.md:3546-3555, http.md:3749-3764