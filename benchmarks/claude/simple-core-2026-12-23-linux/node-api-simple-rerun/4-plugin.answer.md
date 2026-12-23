## na-01
Answer: By default an `EventEmitter` prints a warning (MaxListenersExceededWarning, "Possible EventEmitter memory leak detected") once more than 10 listeners are added for one event. It is not a hard cap. The warning is there to help find memory leaks. You can change the limit per emitter with `emitter.setMaxListeners(n)`; `Infinity` or `0` means unlimited. You can also change the default for all newly created emitters and EventTargets with `events.setMaxListeners(n)` (with no targets) or `events.defaultMaxListeners`.
Sources: events.md:1009-1024, events.md:1792-1811, process.md:631-641

## na-02
Answer: 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:416-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response before it destroys the socket. If new data arrives first, the regular inactivity timeout (`server.timeout`) is reset. You can also set it with the `keepAliveTimeout` option of `http.createServer`.
Sources: http.md:1913-1925, http.md:3546-3555

## na-05
Answer: The default is 16 KiB. You can change it with the `--max-http-header-size` CLI option, or per server or client request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB. Earlier, in v11.4.0 and v10.15.0, the `http_parser` maximum had been set to 8 KiB. If a request has more header data than the limit, parsing aborts with `HPE_HEADER_OVERFLOW`.
Sources: cli.md:1594-1606, http.md:3749-3764, errors.md:3287-3304

## na-06
Answer: `cost` (alias `N`, but you can only specify one of them) must be a power of two greater than one. The default is 16384. `scryptSync` uses the same rule.
Sources: crypto.md:5155-5164, crypto.md:5239-5248

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4348-4356

## na-08
Answer: 65536 bytes (64 KiB). Object mode differs: its default is 16 objects. You can read and change these defaults with `stream.getDefaultHighWaterMark` and `stream.setDefaultHighWaterMark`.
Sources: stream.md:3456-3481, stream.md:3973-3981, stream.md:3597-3605

## na-09
Answer: By default it uses round-robin (`SCHED_RR`). The primary process listens on the port, accepts connections and spreads them across workers, with some built-in logic to avoid overloading a worker. This is not the same on every OS: Windows is the exception, where the default leaves distribution to the operating system (`SCHED_NONE`). Windows will switch to round-robin once libuv can distribute IOCP handles without a large performance cost. The policy is set through `cluster.schedulingPolicy` and is effectively fixed once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:90-105, cluster.md:879-892

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Set `strict: false` to stop it throwing. Note that `allowPositionals` defaults to `false` when `strict` is `true`, and to `true` otherwise.
Sources: util.md:1508-1516, errors.md:2418-2429

## na-11
Answer: `'ax'` works like `'a'` (append) but fails if the path exists. `'ax+'` does the same with reading and appending.
Sources: fs.md:8281-8300

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2262

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It resolves `CAA` records.
Sources: dns.md:611-615, dns.md:1293-1307

## na-14
Answer: 21. `ftp` is one of the special schemes, and its default port is 21.
Sources: url.md:391-410, url.md:522-523

## na-15
Answer: `'iso-8859-2'`. This is listed in the table of encodings supported by default with full ICU data.
Sources: util.md:1990-1991

## na-16
Answer: Buffers from `Buffer.allocUnsafe()` (and from `Buffer.from(array/string)` and `Buffer.concat()`) come from the pre-allocated pool only when `size` is less than `Buffer.poolSize >>> 1`, i.e. half the pool size rounded down. Another section words this as "may" be pooled when size is at most half of `Buffer.poolSize`. `Buffer.allocUnsafeSlow()` never uses the pool. The excerpts I read did not show the numeric default of `Buffer.poolSize`, so I can't confirm it from these documents.
Sources: buffer.md:826-830, buffer.md:5477-5483

## na-17
Answer: The command-line `--max-old-space-size` wins: if it is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1177-1184

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it does not exist. The same advice applies to `fs.access()`.
Sources: fs.md:2754-2770, fs.md:1984-1996

## na-19
Answer: By default the test runner CLI runs `os.availableParallelism() - 1` test files at once; `--test-concurrency` sets this. Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1. With `'none'`, all test files run in the current process. The default isolation is `'process'`, which runs each file in its own child process.
Sources: cli.md:2274-2286, test.md:1290-1298

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, even though Windows treats file names as case-insensitive. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:91-109

## na-21
Answer: NOT DOCUMENTED. The documents never mention GraphQL or MongoDB.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents never mention Kubernetes or PostgreSQL.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs give `server.maxConnections` as an integer with no default. They say that at the threshold Node closes the connection, or in cluster mode routes it to another worker unless `server.dropMaxConnection` is `true`. Since v21.0.0, setting it to `0` drops all incoming connections; before that, `0` meant `Infinity`.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The docs only describe a browser-compatible `WebSocket` client (global since v22.0.0 and stable since v22.4.0, can be disabled with `--no-experimental-websocket`; also exposed in `http` since v22.5.0). No built-in WebSocket server API is described.
Sources: globals.md:1150-1168, http.md:4230-4237, cli.md:1718-1724

## na-25
Answer: NOT DOCUMENTED. The docs give a default request header size limit (16 KiB, `maxHeaderSize`) but no default limit on request body size. They only mention using `Content-Length` and `strictContentLength` checks.
Sources: http.md:3546-3555, http.md:3749-3764, http.md:426-435