## na-01
Answer: By default you can register 10 listeners for a single event (`events.defaultMaxListeners`). It is not a hard cap. Node still lets you add more listeners, but it prints a "possible EventEmitter memory leak" trace warning (`MaxListenersExceededWarning`) to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters through `events.defaultMaxListeners`. Setting it to a value that is not a positive number throws a `RangeError`.
Sources: events.md:1150-1172, events.md:1194-1201

## na-02
Answer: The `backlog` defaults to 511 (not 512). The OS sets the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:416-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, Node sets it to 1. Non-integer delays are truncated to an integer. The default delay is 1. If the callback is not a function, a `TypeError` is thrown.
Sources: timers.md:234-245

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket. If new data arrives before then, the regular `server.timeout` inactivity timeout is reset.
Sources: http.md:1913-1925, http.md:3546-3552, https.md:225-233

## na-05
Answer: The default is 16 KiB (16384 bytes). It did change: in v13.13.0 the default rose from 8 KiB to 16 KiB. You can configure it with `--max-http-header-size`, or override it per server or request with the `maxHeaderSize` option.
Sources: cli.md:1594-1606, http.md:3749-3764, http.md:3553-3556

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You can specify only one of `cost` and `N`.
Sources: crypto.md:5155-5164, crypto.md:5239-5248

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4348-4356

## na-08
Answer: The default highWaterMark is 65536 (64 KiB). Object mode differs: its default is 16 (objects). You can change the defaults with `stream.setDefaultHighWaterMark(objectMode, value)`.
Sources: stream.md:3456-3481

## na-09
Answer: By default it uses round-robin: the primary process accepts connections and spreads them across the workers. It is not the same on every OS. Round-robin (`SCHED_RR`) is the default everywhere except Windows. The alternative, `SCHED_NONE`, leaves distribution to the operating system. The policy is a global setting and is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:90-105, cluster.md:879-892

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared argument throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1515, errors.md:2418-2429

## na-11
Answer: `'ax'` is like `'a'` (append) but fails if the path exists. `'ax+'` is the same for reading and appending.
Sources: fs.md:8281-8300

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2262

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It resolves CAA records for the hostname.
Sources: dns.md:611-615, dns.md:1293-1307

## na-14
Answer: Port 21. If you assign the default port, `url.port` becomes the empty string.
Sources: url.md:389-410

## na-15
Answer: `'latin2'` is an alias of `'iso-8859-2'`.
Sources: util.md:1990-1991

## na-16
Answer: The pool is used when `size` is less than or equal to half of `Buffer.poolSize`. Another passage words it as "less than `Buffer.poolSize >>> 1`". `Buffer.poolSize` defaults to 8192 bytes and can be changed. The pool is also used by `Buffer.from(string)`, `Buffer.from(array)` and `Buffer.concat()`. `Buffer.allocUnsafeSlow()` and `Buffer.alloc()` never use it.
Sources: buffer.md:826-838, buffer.md:1496-1505, buffer.md:5477-5483

## na-17
Answer: `--max-old-space-size` wins. If it is set on the command line, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1177-1182

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it does not exist.
Sources: fs.md:2754-2759

## na-19
Answer: The CLI flag `--test-concurrency` defaults to `os.availableParallelism() - 1` test files at once. Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1. The default isolation mode is `'process'`. The programmatic `run()` option `concurrency` defaults to `false`, meaning one file at a time.
Sources: cli.md:2274-2286, cli.md:1129-1141, test.md:1271-1281

## na-20
Answer: No. `basename` compares the suffix case-sensitively: `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:91-109

## na-21
Answer: NOT DOCUMENTED. The documentation does not mention GraphQL or MongoDB anywhere.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documentation does not mention Kubernetes or PostgreSQL anywhere.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs describe `server.maxConnections` as an integer threshold but give no default. When it is reached, the connection is closed, or in cluster mode it is routed to another worker unless `server.dropMaxConnection` is true. Since v21.0.0, setting it to 0 drops all connections, where 0 used to mean Infinity.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The only related mention is that `ws` and `wss` are special URL schemes (default ports 80 and 443); there is no built-in WebSocket server API.
Sources: url.md:389-398, url.md:522-523

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` options document a default request-header limit (`maxHeaderSize`, 16 KiB) but no default request body size limit.
Sources: http.md:3540-3560, http.md:3749-3764