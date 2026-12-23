## na-01
Answer: By default you can register up to 10 listeners for a single event. This is not a hard cap. The EventEmitter still accepts more listeners, but it prints a "possible EventEmitter memory leak" warning to stderr (`MaxListenersExceededWarning`). You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for every emitter with `events.defaultMaxListeners`. `setMaxListeners` takes precedence over the global default. Setting `defaultMaxListeners` to anything other than a positive number throws a `RangeError`.
Sources: events.md:1150-1172, events.md:1194-1201, process.md:631-641

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:416-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: 5000 ms (5 seconds). This is the `keepAliveTimeout` option of `http.createServer`: how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:3546-3555

## na-05
Answer: The default is 16 KiB. It changed in v13.13.0, when the default rose from 8 KiB to 16 KiB. You can configure it with `--max-http-header-size`, or override it per server or request with the `maxHeaderSize` option.
Sources: cli.md:1594-1606, http.md:3749-3764

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You may specify only one of `cost` and `N`.
Sources: crypto.md:5155-5164, crypto.md:5239-5248

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4348-4356

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 (objects). You can change the defaults with `stream.setDefaultHighWaterMark(objectMode, value)`.
Sources: stream.md:3456-3481

## na-09
Answer: By default it uses round-robin (`SCHED_RR`). The primary process accepts connections and spreads them across the workers, with some logic to avoid overloading a worker. This is not the same on every OS: Windows is the exception and leaves distribution to the OS (`SCHED_NONE`). The policy is a global setting and is effectively frozen once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
Sources: cluster.md:90-105, cluster.md:879-892

## na-10
Answer: Yes, by default, because `strict` defaults to `true`. With strict mode on, an option that isn't configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Setting `strict: false` turns this off.
Sources: util.md:1503-1516, errors.md:2418-2429

## na-11
Answer: `'ax'`, which works like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending.
Sources: fs.md:8281-8300

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2262

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)`. It returns certification authority authorization records, for example `{critical: 0, iodef: ...}`. The equivalent long form is `dns.resolve()` with rrtype `'CAA'`.
Sources: dns.md:611-615, dns.md:432-437, dns.md:1293-1307

## na-14
Answer: Port 21.
Sources: url.md:391-398

## na-15
Answer: `'iso-8859-2'`. This comes from the table of encodings supported by default with full ICU data.
Sources: util.md:1990-1991

## na-16
Answer: `Buffer.allocUnsafe()` takes memory from the shared pool when `size` is less than `Buffer.poolSize >>> 1`, which is half the pool size, or 4 KiB with the default. The docs are inconsistent here: other passages say "less than or equal to half". `Buffer.poolSize` defaults to 8192 bytes and can be modified. `Buffer.alloc()` and `Buffer.allocUnsafeSlow()` never use the pool.
Sources: buffer.md:826-838, buffer.md:867-872, buffer.md:1496-1505, buffer.md:5477-5483

## na-17
Answer: The command-line `--max-old-space-size` wins: it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`. Separately, V8 options such as `--max-old-space-size` are not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1177-1184, worker_threads.md:1143-1150

## na-18
Answer: Checking first creates a race condition, because other processes can change the file's state between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it doesn't exist.
Sources: fs.md:2754-2770

## na-19
Answer: By default, up to `os.availableParallelism() - 1` test files run at once. You can change this with `--test-concurrency`. Yes, it changes without isolation: if `--experimental-test-isolation` is `'none'`, the concurrency flag is ignored and concurrency is 1. The default isolation mode is `'process'`.
Sources: cli.md:2274-2286, cli.md:1129-1141

## na-20
Answer: No. `basename` compares the suffix case-sensitively, even on Windows. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:91-109

## na-21
Answer: NOT DOCUMENTED. The documentation doesn't mention GraphQL or MongoDB.
Sources: none (searched the whole corpus; no matches)

## na-22
Answer: NOT DOCUMENTED. The documentation doesn't mention Kubernetes or PostgreSQL.
Sources: none (searched the whole corpus; no matches)

## na-23
Answer: NOT DOCUMENTED. The `server.maxConnections` section gives no default. It says that when the threshold is reached, the connection is closed (or, in cluster mode, sent to another worker by default). Since v21.0.0, setting it to 0 drops all incoming connections instead of meaning Infinity.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The documentation only describes `WebSocket` as a browser-compatible implementation, available as a global since v21/v20.10 and stable since v22.4.0. It says nothing about creating a WebSocket server.
Sources: http.md:4229-4236, globals.md:1150-1168

## na-25
Answer: NOT DOCUMENTED. The HTTP documentation gives no default request-body size limit for `http.createServer`. It only covers the header size limit (16 KiB) and using `Content-Length` to limit body size.
Sources: http.md:3546-3555, http.md:426-435, http.md:3749-3764