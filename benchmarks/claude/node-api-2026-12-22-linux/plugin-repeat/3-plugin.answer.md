## na-01
Answer: By default, an event can have up to 10 listeners (`events.defaultMaxListeners`). It is not a hard cap. The emitter still accepts more listeners, but it prints a trace warning to stderr about a "possible EventEmitter memory leak". You can change the limit for one emitter with `emitter.setMaxListeners(n)`, which takes precedence. To change it for all emitters, including ones already created, set `events.defaultMaxListeners`. A value that is not a positive number throws a `RangeError`.
Sources: events.md:1156-1172

## na-02
Answer: The `backlog` parameter defaults to 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: `keepAliveTimeout` defaults to 5000 ms. This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:3545-3552

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with `--max-http-header-size`, or with the `maxHeaderSize` option per server or request. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3757-3764; cli.md:1606; http.md:3838-3841

## na-06
Answer: `cost` (N) must be a power of two greater than one. The default is 16384. The same rule applies to `crypto.scrypt` and `crypto.scryptSync`.
Sources: crypto.md:5159-5160; crypto.md:5242-5244

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects. You can change the defaults with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3464-3468; stream.md:3478-3481

## na-09
Answer: The default is round-robin (`SCHED_RR`): the primary process accepts connections and spreads them across workers, avoiding overloading any one worker. This is not the same on every OS. Windows is the exception and leaves distribution to the OS (`SCHED_NONE`, where workers accept connections directly). Windows will switch to round-robin once libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`).
Sources: cluster.md:98-109; cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an undeclared argument throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Strict mode also throws when an argument does not match its configured `type`. With `strict: false` it does not throw.
Sources: util.md:1509-1512; errors.md:2426-2429

## na-11
Answer: The `'ax'` flag works like `'a'` (append) but fails if the path exists. `'ax+'` is the same for read and append. The exclusive `x` flag (`O_EXCL`) may not work on network file systems.
Sources: fs.md:8283-8297; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`. The promise version is `dnsPromises.resolveCaa(hostname)`. Both resolve CAA records.
Sources: dns.md:606-615; dns.md:1301-1307

## na-14
Answer: Port 21.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'`. This is listed under encodings supported by default with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the pre-allocated internal pool only when `size` is less than `Buffer.poolSize >>> 1`, which is half the pool size, rounded down. (Another passage says "less than or equal to half".) The pool is a `Buffer` of size `Buffer.poolSize`. The default value of `Buffer.poolSize` was not in the passages I read. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:824-838

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options like this one cannot be passed through the Worker's `execArgv`.
Sources: worker_threads.md:1175-1185; worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because another process may change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback takes a non-standard single boolean argument.
Sources: fs.md:2728; fs.md:2745-2760

## na-19
Answer: By default, the test runner runs `os.availableParallelism() - 1` test files at once (`--test-concurrency`). Yes, it changes: if isolation is set to `'none'`, the flag is ignored and concurrency is 1, with all files running in the current process. Isolation defaults to `'process'`.
Sources: cli.md:2283-2286; test.md:1294-1297

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The documents say what happens when the `maxConnections` threshold is reached: the connection is closed, or in cluster mode it goes to another worker. They also say that since v21.0.0 a value of 0 drops all connections, where earlier versions treated 0 as Infinity. No default value is given.
Sources: net.md:612-621; net.md:307-317

## na-24
Answer: NOT DOCUMENTED. The documents describe only a browser-compatible `WebSocket` (client) on the HTTP page, added in v22.5.0. They also show an example that answers an `'upgrade'` request on an `http.Server` by writing a 101 handshake by hand and echoing the socket, but they describe no built-in WebSocket server API.
Sources: http.md:4236; http.md:712-808

## na-25
Answer: NOT DOCUMENTED. The documents give limits for header size (16 KiB), header count (2000) and `maxRequestsPerSocket` (0, meaning no limit), but no default limit on request body size.
Sources: http.md:3757-3764; http.md:1072-1074; http.md:1882-1891