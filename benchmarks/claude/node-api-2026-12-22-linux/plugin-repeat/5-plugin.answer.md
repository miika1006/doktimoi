## na-01
Answer: By default, an EventEmitter allows up to 10 listeners for a single event before it complains. This is not a hard cap. If you add more, the listeners are still added, but Node prints a trace warning to stderr about a "possible EventEmitter memory leak". The warning's name is `MaxListenersExceededWarning`, and you can inspect it with `process.on('warning')`; it has `emitter`, `type` and `count` properties. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. The default change affects all instances, including ones created before it, but `setMaxListeners(n)` still takes precedence. A value that is not a positive number throws a `RangeError`.
Sources: events.md:1150-1182, events.md:1197-1201

## na-02
Answer: If you leave the backlog out, it defaults to 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: By default it waits 5000 ms (5 seconds). This is `keepAliveTimeout`: how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:1919, http.md:3548-3552

## na-05
Answer: The default is 16384 bytes (16 KiB), set by `--max-http-header-size` or the server's `maxHeaderSize` option. It did change: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606, http.md:3553-3556

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one, and the default is 16384. You may set only one of `cost` and `N`. It is also an error when roughly `128 * N * r > maxmem`; the default `maxmem` is 32 * 1024 * 1024.
Sources: crypto.md:5155-5168

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default highWaterMark is 65536 (64 KiB). In object mode it is 16 (objects). You can read and change these defaults with `stream.getDefaultHighWaterMark(objectMode)` and `stream.setDefaultHighWaterMark(objectMode, value)`.
Sources: stream.md:3464-3481

## na-09
Answer: By default it uses round-robin: the primary process listens on the port, accepts new connections and distributes them across the workers, with some logic to avoid overloading one worker. It is not the same on every OS: round-robin (`SCHED_RR`) is the default everywhere except Windows. The other method (`SCHED_NONE`) leaves distribution to the operating system: the primary sends the listen socket to workers, which accept connections directly. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is effectively frozen once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
Sources: cluster.md:98-109, cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Set `strict: false` to avoid the error.
Sources: util.md:1509-1512, errors.md:2426-2429

## na-11
Answer: `'ax'` is like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading and appending. On POSIX, the exclusive flag also fails when the path is a symbolic link, even if the link points to a path that does not exist. It might not work with network file systems.
Sources: fs.md:8289-8294, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2258

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It resolves `CAA` records and returns an array of objects such as `{critical: 0, iodef: ...}` or `{critical: 128, issue: ...}`.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: Port 21. If you set the port to the scheme's default, `url.port` becomes the empty string.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'`. This is listed in the table of encodings supported by default with full ICU data.
Sources: util.md:1986-1993

## na-16
Answer: `Buffer.allocUnsafe()` uses the shared pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). The pool size defaults to 8192 bytes. The same section says `allocUnsafe(size).fill(fill)` uses the pool when `size` is less than or equal to half of `Buffer.poolSize`. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:824-838, buffer.md:1502

## na-17
Answer: `--max-old-space-size` wins: if that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options such as `--max-old-space-size` are not supported in the Worker's own `execArgv`.
Sources: worker_threads.md:1180-1182, worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because other processes may change the file's state between the two calls. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists()` is also deprecated; the documents point to `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2728, fs.md:2754-2758

## na-19
Answer: By default it runs `os.availableParallelism() - 1` test files at once; you can change this with `--test-concurrency`. Yes, isolation changes it: with `--experimental-test-isolation=none`, that flag is ignored and concurrency is 1, because all test files run in the current process. The default isolation is `'process'`, which runs each file in its own child process.
Sources: cli.md:2283-2286, test.md:1294-1297

## na-20
Answer: No. `basename` treats the suffix as case-sensitive even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB at all.
Sources: none (index search for "graphql" and "mongodb" found no matches)

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL at all.
Sources: none (index search for "kubernetes" and "postgresql" found no matches)

## na-23
Answer: NOT DOCUMENTED. The documents give no default value; they only say what happens at the threshold. Outside cluster mode the connection is closed; in cluster mode it is routed to another worker by default, unless `server.dropMaxConnection` is `true`. Since v21.0.0, setting it to 0 drops all connections, where before 0 meant Infinity.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. There is no built-in WebSocket server API. The documents only describe a browser-compatible `WebSocket` client (added in v22.5.0), an example that handles the HTTP `'upgrade'` event by writing the handshake headers to the socket by hand, and HTTP/2's extended CONNECT protocol, which can be used to tunnel protocols such as WebSockets.
Sources: http.md:4229-4236, http.md:769-808, http2.md:3729-3733

## na-25
Answer: NOT DOCUMENTED. The documents state no default request-body size limit for `http.createServer`; they only document related limits such as `maxHeaderSize` (16 KiB) and `maxRequestsPerSocket` (0, no limit).
Sources: http.md:3517-3559, http.md:1882-1891