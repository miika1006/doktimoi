## na-01
Answer: By default, an event can have at most 10 listeners. It is not a hard cap. The emitter still accepts more listeners, but it writes a "possible EventEmitter memory leak" warning to stderr (a `MaxListenersExceededWarning`). You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`, which must be a positive number or a `RangeError` is thrown. `setMaxListeners(n)` takes precedence over `defaultMaxListeners`.
Sources: events.md:1150-1201

## na-02
Answer: The default backlog is 511 (not 512). The actual queue length is decided by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:416-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: By default it waits 5000 ms (5 seconds) of inactivity after the last response before destroying the socket (`keepAliveTimeout`).
Sources: http.md:3546-3555; https.md:225-233

## na-05
Answer: The default is 16 KiB. It changed in v13.13.0, when the default went from 8 KiB to 16 KiB. You can change it with `--max-http-header-size`, or per server or request with the `maxHeaderSize` option.
Sources: cli.md:1594-1606; http.md:3749-3764

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You can specify only one of `cost` or `N`.
Sources: crypto.md:5155-5164; crypto.md:5239-5248

## na-07
Answer: Exit code 9 (Invalid Argument). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4348-4356

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16. You can change these defaults with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3456-3481

## na-09
Answer: By default it uses round-robin (`SCHED_RR`): the primary process accepts connections and spreads them across workers, with some logic to avoid overloading a worker. This is the default on every OS except Windows, where distribution is left to the OS (`SCHED_NONE`). Windows will switch to round-robin once libuv can distribute IOCP handles without a large performance hit. The policy is global and is fixed once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:90-105; cluster.md:879-892

## na-10
Answer: Yes, when `strict` is `true`. In that case `util.parseArgs()` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION` for any argument not configured in `options`.
Sources: errors.md:2418-2429

## na-11
Answer: `'ax'`, which works like `'a'` but fails if the path exists. `'ax+'` does the same for read-and-append.
Sources: fs.md:8281-8300

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2262

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or the promise version `dnsPromises.resolveCaa(hostname)`. It resolves CAA records.
Sources: dns.md:611-615; dns.md:1293-1307; dns.md:432-437

## na-14
Answer: Port 21.
Sources: url.md:389-399

## na-15
Answer: `'iso-8859-2'`. This is listed under the encodings supported by default with full ICU data.
Sources: util.md:1990-1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the shared pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, which is 4 KiB with the default pool). The default `Buffer.poolSize` is 8192 bytes, and you can change it. `Buffer.alloc()` and `Buffer.allocUnsafeSlow()` never use the pool. One wording difference: buffer.md:826-830 says "less than" half the pool, while buffer.md:832-838 and 5477-5483 say "less than or equal to" half.
Sources: buffer.md:826-838; buffer.md:1496-1505; buffer.md:867-872; buffer.md:5477-5483

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1177-1184

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open. The docs recommend opening, reading or writing the file directly and handling the error, for example `EEXIST` with the `'wx'` flag.
Sources: fs.md:2754-2816

## na-19
Answer: By default the CLI runs `os.availableParallelism() - 1` test files at once (`--test-concurrency`). If `--experimental-test-isolation` is set to `'none'`, the flag is ignored and concurrency is 1. The default isolation mode is `'process'`.
Sources: cli.md:2274-2286; cli.md:1129-1141

## na-20
Answer: No. `basename` compares the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:91-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB anywhere.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs describe `server.maxConnections` only as an integer and give no default value. They say what happens at the threshold: outside cluster mode the connection is closed, and in cluster mode it is routed to another worker unless `dropMaxConnection` is `true`. Since v21.0.0, a value of 0 drops all connections; before that, 0 meant Infinity.
Sources: net.md:601-631; net.md:299-309

## na-24
Answer: NOT DOCUMENTED. The only built-in WebSocket the docs describe is a browser-compatible `WebSocket` (added in v22.5.0, exposed globally and disabled with `--no-experimental-websocket`). They do not explain how to create a WebSocket server.
Sources: http.md:4229-4236; cli.md:1718-1724

## na-25
Answer: NOT DOCUMENTED. The docs give no default request body size limit for `http.createServer`. They document header limits (16 KiB for header size, 2000 for header count) and say to set `Content-Length` to limit a body.
Sources: http.md:3546-3555; http.md:1818-1826; http.md:426-435