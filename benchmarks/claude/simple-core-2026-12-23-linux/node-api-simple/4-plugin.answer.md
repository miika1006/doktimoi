## na-01
Answer: By default an event can have up to 10 listeners before Node warns. It is not a hard cap. The EventEmitter still accepts more listeners, but prints a "possible EventEmitter memory leak" warning to stderr (the warning is named `MaxListenersExceededWarning`). You can change the limit for one emitter with `emitter.setMaxListeners(n)`, which takes precedence, or for every emitter with `events.defaultMaxListeners`. Setting `defaultMaxListeners` to anything other than a positive number throws a `RangeError`.
Sources: events.md:1150-1201

## na-02
Answer: The backlog defaults to 511 (not 512). The queue length you actually get is decided by the OS, through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:414-424

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, Node sets it to 1. Non-integer delays are cut down to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: It waits 5000 ms (5 seconds) by default. This is `keepAliveTimeout`: how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:3546-3552; https.md:225-233

## na-05
Answer: The default is 16 KiB, set with `--max-http-header-size` or per server/request with the `maxHeaderSize` option. It did change: in v13.13.0 the default went from 8 KiB to 16 KiB. (A separate limit, `server.maxHeadersCount`, caps the number of headers at 2000 by default.)
Sources: cli.md:1594-1606; http.md:3749-3764

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You may set only one of `cost` and `N`.
Sources: crypto.md:5155-5164

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4348-4356

## na-08
Answer: The default highWaterMark is 65536 bytes (64 KiB). Object mode does differ: its default is 16. You can read and change these defaults with `stream.getDefaultHighWaterMark()` and `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3456-3481

## na-09
Answer: By default the primary process accepts connections and hands them to workers in round-robin order (`SCHED_RR`), with some built-in logic to avoid overloading one worker. It is not the same everywhere: round-robin is the default on all platforms except Windows. The other policy, `SCHED_NONE`, leaves distribution to the operating system. The policy is effectively frozen once the first worker is spawned or `setupPrimary()` is called, whichever happens first.
Sources: cluster.md:90-105; cluster.md:879-892

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false`, no error is thrown.
Sources: util.md:1509-1512; errors.md:2418-2427

## na-11
Answer: `'ax'`: like `'a'` (append, creating the file if it doesn't exist) but it fails if the path already exists. `'ax+'` does the same with reading and appending.
Sources: fs.md:8281-8294

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2258

## na-13
Answer: `dns.resolveCaa(hostname, callback)`. It resolves `CAA` records, i.e. certification authority authorization records.
Sources: dns.md:611-615

## na-14
Answer: Port 21 (ftp is one of the special schemes).
Sources: url.md:391-398; url.md:522-523

## na-15
Answer: `'iso-8859-2'`.
Sources: util.md:1990-1991

## na-16
Answer: `Buffer.allocUnsafe()` takes memory from the pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). That is 4 KiB with the default pool. `Buffer.poolSize` defaults to 8192 bytes and can be changed. Another passage says "less than or equal to half" the pool size, so the docs differ slightly on the boundary case. `Buffer.alloc()` and `Buffer.allocUnsafeSlow()` never use the pool.
Sources: buffer.md:826-838; buffer.md:867-872; buffer.md:1496-1505; buffer.md:5477-5483

## na-17
Answer: `--max-old-space-size` wins: if it is set on the command line, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1177-1182

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open/read/write. Instead, open, read or write the file directly and handle the error if it doesn't exist (for example, `EEXIST` when using the `'wx'` flag).
Sources: fs.md:2754-2816

## na-19
Answer: For the test runner CLI (`--test-concurrency`), the default is `os.availableParallelism() - 1` files at once. Yes, it changes without isolation: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1. The default isolation mode is `'process'`. For the programmatic `run()`, `concurrency` defaults to `false`, meaning one file at a time; `true` means `os.availableParallelism() - 1`.
Sources: cli.md:2274-2286; cli.md:1129-1141; test.md:1271-1281

## na-20
Answer: No. `basename` compares the suffix case-sensitively, even on Windows. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:91-106

## na-21
Answer: NOT DOCUMENTED. The documents never mention GraphQL or MongoDB, and the search turned up no built-in client for either.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents never mention Kubernetes or PostgreSQL.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The `server.maxConnections` entry gives no default. It only says that at the threshold Node closes the connection when not in cluster mode, or by default routes it to another worker in cluster mode (`dropMaxConnection: true` closes it instead). Since v21.0.0, setting it to 0 drops all incoming connections; before that, 0 meant Infinity.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The documents only describe `WebSocket` as a browser-compatible client implementation (a stable global since v22.4.0, which `--no-experimental-websocket` turns off). They describe no built-in WebSocket server.
Sources: globals.md:1150-1168; http.md:4229-4236

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` options shown give limits for headers (`maxHeaderSize`, 16 KiB by default) and timeouts, but no default limit on request body size.
Sources: http.md:3546-3555; http.md:3749-3764