All 25 answers are below. 20 are answered by the docs. 5 are not documented: na-21, na-22, na-23, na-24 and na-25. On na-16 the docs disagree with themselves about whether the pool cut-off is "less than" or "less than or equal to" half the pool size; I've given both.

## na-01
Answer: By default you can register at most 10 listeners for any single event (`events.defaultMaxListeners`). It is not a hard cap. Node still lets you add more, but prints a "possible EventEmitter memory leak" warning to stderr. The warning's name is `MaxListenersExceededWarning`. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, which takes precedence over the default. You can change it for all emitters with `events.defaultMaxListeners`; if that value is not a positive number, a `RangeError` is thrown.
Sources: events.md:1150-1172, events.md:1194-1201, process.md:631-641

## na-02
Answer: The default `backlog` is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:416-426

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default `delay` is 1.
Sources: timers.md:234-245

## na-04
Answer: 5000 ms (5 seconds) by default (`server.keepAliveTimeout`, also the `keepAliveTimeout` option of `createServer`). This is how long the server waits for more incoming data after it has finished writing the last response, before it destroys the socket. If new data arrives first, the regular inactivity timeout (`server.timeout`) is reset.
Sources: http.md:1913-1925, http.md:3546-3555, https.md:225-233

## na-05
Answer: The default is 16 KiB (`http.maxHeaderSize`). You can configure it with `--max-http-header-size`, or override it per server or request with the `maxHeaderSize` option. It did change: v13.13.0 raised the default from 8 KiB to 16 KiB. Earlier, in v11.4.0 / v10.15.0, the `http_parser` maximum header size was set to 8 KiB.
Sources: cli.md:1594-1606, http.md:3749-3764, errors.md:3287-3304

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You may specify only one of `cost` and `N`.
Sources: crypto.md:5155-5164, crypto.md:5239-5248

## na-07
Answer: Exit code 9 (Invalid Argument). It means either an unknown option was given, or an option that requires a value was given without one.
Sources: process.md:4348-4356

## na-08
Answer: The default is 65536 bytes (64 KiB). Object mode differs: its default is 16 (objects). You can change the defaults with `stream.setDefaultHighWaterMark(objectMode, value)`.
Sources: stream.md:3456-3481

## na-09
Answer: By default it uses round-robin (`SCHED_RR`): the primary process accepts connections and spreads them across workers, avoiding overloading any one worker. This is not the same on every OS. Windows is the exception, and it will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. The other policy, `SCHED_NONE`, leaves distribution to the OS. The setting is frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:879-892, cluster.md:90-105

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and then an option not declared in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` no error is thrown.
Sources: util.md:1509-1516, errors.md:2418-2429

## na-11
Answer: `'ax'`, which is like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading and appending.
Sources: fs.md:8281-8300

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2254-2262

## na-13
Answer: `dns.resolveCaa()`, which is the same as `dns.resolve()` with rrtype `'CAA'`. The promises version is `dnsPromises.resolveCaa()`.
Sources: dns.md:432-437, dns.md:1194-1199

## na-14
Answer: Port 21.
Sources: url.md:391-399

## na-15
Answer: `'iso-8859-2'`. This is listed among the encodings supported with full ICU data; the supported set depends on how Node was built.
Sources: util.md:1977-1991

## na-16
Answer: The pool is used by `Buffer.allocUnsafe()`, `Buffer.from(array)`, `Buffer.from(string)` and `Buffer.concat()` when `size` is less than `Buffer.poolSize >>> 1`. That is 4 KiB with the default pool size. Other passages say "less than or equal to half" `Buffer.poolSize`. `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc()` and `Buffer.allocUnsafeSlow()` never use the pool.
Sources: buffer.md:826-838, buffer.md:867-872, buffer.md:1496-1505, buffer.md:5477-5483

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1177-1184

## na-18
Answer: It creates a race condition, because other processes may change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it doesn't exist.
Sources: fs.md:2754-2770

## na-19
Answer: By default it runs `os.availableParallelism() - 1` test files at once (`--test-concurrency`). Yes, that changes without isolation: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1. The default isolation mode is `'process'`.
Sources: cli.md:2274-2286, cli.md:1129-1141

## na-20
Answer: No. `basename` compares the suffix case-sensitively, even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:91-109

## na-21
Answer: NOT DOCUMENTED. The docs never mention GraphQL or MongoDB.
Sources: none (searched the indexed docs; no matches)

## na-22
Answer: NOT DOCUMENTED. The docs never mention Kubernetes or PostgreSQL.
Sources: none (searched the indexed docs; no matches)

## na-23
Answer: NOT DOCUMENTED. The docs give no default value. They say that once the connection count reaches `server.maxConnections`, Node closes new connections outside cluster mode, and in cluster mode routes them to another worker unless `dropMaxConnection` is true. Since v21.0.0, setting it to 0 drops all connections; before, 0 meant Infinity.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The docs only describe `WebSocket` as a browser-compatible implementation, available as a global since v22.4.0 and stable. They don't describe a built-in WebSocket server API.
Sources: globals.md:1150-1168, http.md:4229-4236

## na-25
Answer: NOT DOCUMENTED. The docs give no default request body size limit for `http.createServer`; the related limits they do cover are header size (`maxHeaderSize`, 16 KiB) and `Content-Length` checks via `strictContentLength`.
Sources: http.md:3546-3555, http.md:426-435, http.md:3749-3764