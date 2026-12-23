## na-01
Answer: The default is 10 listeners for any single event (`events.defaultMaxListeners`). It is not a hard cap. Node still lets you add more listeners, but it prints a "possible EventEmitter memory leak" warning (MaxListenersExceededWarning) to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, which takes precedence over the default, or for all emitters with `events.defaultMaxListeners`. Setting the default to anything other than a positive number throws a `RangeError`.
Sources: events.md:1150-1172, process.md:631-641

## na-02
Answer: 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:416-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: 5000 ms (5 seconds) by default, set by `server.keepAliveTimeout` or the `keepAliveTimeout` option of `createServer`. If new data arrives before this timeout fires, the regular inactivity timeout (`server.timeout`) is reset.
Sources: http.md:1913-1925, http.md:3546-3555

## na-05
Answer: 16 KiB by default. You can change it with `--max-http-header-size` or with the `maxHeaderSize` option for individual servers and client requests. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB. Earlier, in v11.4.0/v10.15.0, the max header size in `http_parser` had been set to 8 KiB.
Sources: cli.md:1594-1606, http.md:3749-3764, errors.md:3287-3304

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You may specify only one of `cost` or `N`.
Sources: crypto.md:5155-5164

## na-07
Answer: Exit code 9 (Invalid Argument). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4348-4356

## na-08
Answer: 65536 bytes (64 KiB). Object mode differs: the default there is 16 (objects). You can read or change these defaults with `stream.getDefaultHighWaterMark(objectMode)` and `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3456-3481, stream.md:3597-3605, stream.md:3973-3981

## na-09
Answer: By default it uses round-robin (`SCHED_RR`): the primary process accepts connections and spreads them across the workers. It is not the same on every OS. Round-robin is the default everywhere except Windows. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. The setting is frozen once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
Sources: cluster.md:90-105, cluster.md:879-892

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1508-1512, errors.md:2418-2429

## na-11
Answer: `'ax'` works like `'a'` but fails if the path exists. `'ax+'` is the read-and-append version.
Sources: fs.md:8281-8300

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200`.
Sources: fs.md:2254-2262

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It resolves CAA records.
Sources: dns.md:611-615, dns.md:1293-1307

## na-14
Answer: Port 21.
Sources: url.md:391-398

## na-15
Answer: `'iso-8859-2'`. This comes from the table of encodings supported with full ICU data.
Sources: util.md:1990-1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, floored). The overview section instead says "less than or equal to half" and that the pool "may" be used. The default `Buffer.poolSize` is 8192 bytes, so the threshold is 4 KiB. The value can be modified. `Buffer.allocUnsafeSlow()` and `Buffer.alloc()` never use the pool.
Sources: buffer.md:826-838, buffer.md:867-872, buffer.md:1496-1505, buffer.md:5477-5483

## na-17
Answer: `--max-old-space-size` wins. If it is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1177-1184

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist.
Sources: fs.md:2754-2770

## na-19
Answer: By default it runs `os.availableParallelism() - 1` test files at once. Yes, that changes without isolation: if isolation is `'none'`, the `--test-concurrency` flag is ignored and concurrency is 1. The default isolation is `'process'`, which runs each file in its own child process.
Sources: cli.md:2274-2286, test.md:1290-1298

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`. This is true even though Windows itself usually treats file names case-insensitively.
Sources: path.md:91-109

## na-21
Answer: NOT DOCUMENTED. Neither GraphQL nor MongoDB appears anywhere in the documents.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Neither Kubernetes nor PostgreSQL appears anywhere in the documents.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs describe `server.maxConnections` as an integer threshold but give no default. They say that when the threshold is reached, Node closes the connection, or routes it to another worker in cluster mode. Since v21.0.0, setting it to 0 drops all incoming connections, whereas before 0 meant Infinity.
Sources: net.md:599-621, net.md:623-631

## na-24
Answer: NOT DOCUMENTED. The docs only describe `WebSocket` as a browser-compatible implementation, available as a global that is stable since v22.4.0 and can be disabled with `--no-experimental-websocket`. They say nothing about creating a WebSocket server.
Sources: globals.md:1150-1168, http.md:4229-4236

## na-25
Answer: NOT DOCUMENTED. The docs give header limits (`maxHeaderSize` 16 KiB, `maxHeadersCount` 2000) and say `Content-Length` can limit response body size, but they state no default maximum request body size.
Sources: http.md:3546-3555, http.md:1818-1826, http.md:426-435