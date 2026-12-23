## na-01
Answer: By default an emitter warns once more than 10 listeners are added for a single event, with a "possible EventEmitter memory leak" warning (MaxListenersExceededWarning). It is not a hard cap. Node still adds the extra listeners and only prints a trace warning to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, where `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, but `setMaxListeners` takes precedence. A `RangeError` is thrown if `defaultMaxListeners` is set to anything other than a positive number.
Sources: events.md:1150-1172, events.md:1009-1024, process.md:631-641

## na-02
Answer: If you leave it out, `backlog` defaults to 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:416-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: 5000 ms (5 seconds). This is the `keepAliveTimeout` default: how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:3546-3552, https.md:225-233

## na-05
Answer: The default is 16 KiB. It can be changed with the `--max-http-header-size` CLI option, or per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606, http.md:3749-3764

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You can specify only one of `cost` and `N`.
Sources: crypto.md:5155-5164, crypto.md:5239-5248

## na-07
Answer: Exit code 9 (Invalid Argument). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4348-4356

## na-08
Answer: The default `highWaterMark` is 65536 (64 KiB). In object mode it is 16. You can read or change these defaults with `stream.getDefaultHighWaterMark(objectMode)` and `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3456-3481

## na-09
Answer: The default is round-robin (`SCHED_RR`): the primary process accepts connections and hands them to the workers in turn, with some built-in logic to avoid overloading a worker. This is not the same on every OS. Windows is the exception, where the default is to leave distribution to the operating system (`SCHED_NONE`). The policy is global and is effectively frozen once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
Sources: cluster.md:90-105, cluster.md:879-892

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1516, errors.md:2418-2429

## na-11
Answer: `'ax'`, which is like `'a'` but fails if the path exists. `'ax+'` does the same with reading and appending.
Sources: fs.md:8281-8300

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2262

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve CAA records.
Sources: dns.md:611-615, dns.md:1293-1307

## na-14
Answer: Port 21. If you set the port to the scheme's default, `port` becomes the empty string.
Sources: url.md:370-398

## na-15
Answer: `'iso-8859-2'`.
Sources: util.md:1990-1991

## na-16
Answer: `Buffer.allocUnsafe()` slices memory from the pool only for small sizes, and the documents disagree slightly on the exact boundary. One passage says "less than `Buffer.poolSize >>> 1`", which is 4 KiB with the default pool size. Others say "less than or equal to half" of `Buffer.poolSize`. `Buffer.poolSize` defaults to 8192 bytes and can be modified. `Buffer.alloc()` and `Buffer.allocUnsafeSlow()` never use the pool.
Sources: buffer.md:826-838, buffer.md:867-872, buffer.md:1496-1505, buffer.md:5477-5483

## na-17
Answer: The `--max-old-space-size` command-line argument wins: if it is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1177-1184

## na-18
Answer: It creates a race condition, because another process can change the file between the two calls. Instead, open, read or write the file directly and handle the error if it doesn't exist.
Sources: fs.md:2754-2770

## na-19
Answer: By default up to `os.availableParallelism() - 1` test files run at once (the `--test-concurrency` flag). Yes, it changes: if isolation is set to `'none'`, the flag is ignored, concurrency is 1, and all test files run in the current process. The default isolation is `'process'`.
Sources: cli.md:2274-2286, test.md:1294-1297

## na-20
Answer: No. `basename` compares the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`. This holds even though Windows usually treats file names as case-insensitive.
Sources: path.md:91-109

## na-21
Answer: NOT DOCUMENTED. A search for GraphQL and MongoDB found nothing; neither term appears anywhere in the documentation.
Sources: none

## na-22
Answer: NOT DOCUMENTED. A search for Kubernetes and PostgreSQL found nothing; the only built-in database module the search turned up is `node:sqlite`.
Sources: sqlite.md:377-386

## na-23
Answer: NOT DOCUMENTED. The documents give the type ({integer}) and the behaviour at the threshold, but no default. When the limit is reached, the connection is closed, or in cluster mode routed to another worker. Since v21.0.0, setting `0` drops all connections; before that, `0` meant `Infinity`.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. The documents only mention a global `WebSocket`, added in v22.5.0 and described as "a browser-compatible implementation of WebSocket"; they say nothing about a built-in WebSocket server.
Sources: http.md:4229-4236

## na-25
Answer: NOT DOCUMENTED. The documents give no default request body size limit. The related limits they do give are 16 KiB for headers, `maxRequestsPerSocket` (default 0, meaning no limit), and a note that the `Content-Length` header can be used to limit body size.
Sources: http.md:3749-3764, http.md:1876-1891, http.md:426-435