## na-01
Answer: By default you can register up to 10 listeners for any single event. It is not a hard cap. The emitter still accepts more listeners, but it prints a "possible EventEmitter memory leak" warning to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. Setting it to a value that is not a positive number throws a `RangeError`. `setMaxListeners(n)` takes precedence over `defaultMaxListeners`. The `--trace-warnings` flag shows the stack trace for the warning.
Sources: events.md:1150-1195

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings, such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:402-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:222-248

## na-04
Answer: 5000 ms (5 seconds) is the default `keepAliveTimeout`. This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:3548-3552; https.md:225-233

## na-05
Answer: The default is 16384 bytes (16 KiB). You can set it with `--max-http-header-size` or per server/request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606; http.md:3553-3556; http.md:3838-3841

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one, and the default is 16384. You may specify only one of `cost` and `N`. The other defaults are `blockSize` 8 and `parallelization` 1.
Sources: crypto.md:5242-5247 (same text for crypto.scrypt at crypto.md:5159-5160)

## na-07
Answer: Exit code 9 ("Invalid Argument"). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects. You can change the defaults with `stream.setDefaultHighWaterMark(objectMode, value)`.
Sources: stream.md:3464-3481; stream.md:3597-3600

## na-09
Answer: The default is round-robin: the primary process listens on the port, accepts connections and spreads them across workers, with some logic to avoid overloading one worker. It is not the same on every OS: round-robin is the default on all platforms except Windows. The other method has the primary create the listen socket and send it to workers, which then accept connections directly. In practice that method tends to distribute load very unevenly.
Sources: cluster.md:90-115

## na-10
Answer: Yes, by default. `strict` defaults to `true`, so an argument that is not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. So does an argument that does not match its configured `type`. With `strict: false` it does not throw.
Sources: util.md:1509-1515; errors.md:2426-2427

## na-11
Answer: Use `'ax'`: it works like `'a'` (append) but fails if the path exists. `'ax+'` does the same for read and append. The exclusive flag `x` (`O_EXCL`) might not work on network file systems.
Sources: fs.md:8286-8295; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It returns an array of CAA objects, for example `{critical: 0, iodef: ...}` or `{critical: 128, issue: ...}`.
Sources: dns.md:606-615; dns.md:1301-1307

## na-14
Answer: Port 21. If you set the port to the scheme's default, `port` becomes the empty string.
Sources: url.md:381-398

## na-15
Answer: `'iso-8859-2'`. This is listed under the encodings supported with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: The pool is used only when `size` is less than `Buffer.poolSize >>> 1`, which is half the pool size, rounded down. Another passage says "less than or equal to half". The default `Buffer.poolSize` is 8192 bytes, and you can change it. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838; buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins: if it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`. You also cannot pass V8 options like `--max-old-space-size` through the Worker's `execArgv`.
Sources: worker_threads.md:1148-1152; worker_threads.md:1180-1182

## na-18
Answer: It creates a race condition, because another process may change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`). Its callback takes only a boolean, which is inconsistent with other Node.js callbacks.
Sources: fs.md:2728-2760

## na-19
Answer: By default it runs `os.availableParallelism() - 1` test files at once; `--test-concurrency` sets this maximum. Yes, isolation changes it: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1.
Sources: cli.md:2274-2286

## na-20
Answer: No. `basename` treats the suffix as case-sensitive even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:69-109

## na-21
Answer: NOT DOCUMENTED. A search of the documentation found no mention of GraphQL or MongoDB.
Sources: none

## na-22
Answer: NOT DOCUMENTED. A search of the documentation found no mention of Kubernetes or PostgreSQL.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The documents give no default value. They say that when connections reach the threshold, Node.js closes the connection, or in cluster mode routes it to another worker unless `dropMaxConnection` is `true`. Since v21.0.0, setting it to 0 drops all incoming connections (before, 0 meant Infinity).
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The documents mention only a browser-compatible `WebSocket` implementation (added in v22.5.0), not a way to create a WebSocket server. `server.closeAllConnections()` is noted as not destroying sockets upgraded to WebSocket.
Sources: http.md:4229-4236; http.md:1708-1712

## na-25
Answer: NOT DOCUMENTED. The documents give no default limit on request body size. Related defaults they do give are a 16 KiB `maxHeaderSize`, `maxRequestsPerSocket` of 0 (no limit), and `request.maxHeadersCount` of 2000.
Sources: http.md:3548-3556; http.md:1882-1891; http.md:1072-1074