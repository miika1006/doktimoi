## na-01
Answer: By default an event can have up to 10 listeners. It is not a hard cap. Node still lets you add more listeners, but it prints a trace warning to stderr about a "possible EventEmitter memory leak". The warning's `name` is `MaxListenersExceededWarning`, and it carries `emitter`, `type` and `count` properties. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. `setMaxListeners` takes precedence over the global default. Setting `events.defaultMaxListeners` to anything other than a positive number throws a `RangeError`.
Sources: events.md:1150-1201

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the real queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:415-424

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds). This is how long the server waits for more data after it finishes writing the last response before it destroys the socket. A value of 0 turns the keep-alive timeout off. Changing the value only affects new connections.
Sources: http.md:1919-1933; http.md:3549-3552

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with `--max-http-header-size`, or per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went up from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606; http.md:3757-3764; http.md:3553-3556

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one, and the default is 16384. You can specify `cost` or `N`, but not both. It is an error if roughly `128 * N * r > maxmem`; `maxmem` defaults to 32 * 1024 * 1024.
Sources: crypto.md:5158-5168; crypto.md:5242-5244

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode is different: its default is 16 (objects). You can change these defaults with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3456-3481

## na-09
Answer: The default is round-robin (`SCHED_RR`): the primary process accepts connections and hands them to workers in turn. It is not the same on every OS. Windows is the exception, where the scheduling is left to the operating system. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or with the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`).
Sources: cluster.md:98-109; cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and then an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false`, no error is thrown.
Sources: util.md:1509-1512; errors.md:2426-2429

## na-11
Answer: `'ax'` works like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag `x` (`O_EXCL`) might not work on network file systems.
Sources: fs.md:8283-8297; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2264

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API.
Sources: dns.md:606-615; dns.md:1301-1307

## na-14
Answer: Port 21. If you set the port to the protocol's default, `url.port` becomes `''`.
Sources: url.md:381-401

## na-15
Answer: It resolves to `'iso-8859-2'`. This is listed among the encodings supported by default with full ICU data.
Sources: util.md:1988-1993

## na-16
Answer: The pool is used when the size is at most half of `Buffer.poolSize`. The pool size defaults to 8192 bytes and can be changed. The docs word the boundary two ways: in places "less than or equal to half", and elsewhere "less than `Buffer.poolSize >>> 1` (4 KiB with the default)". `Buffer.alloc()` and `Buffer.allocUnsafeSlow()` never use the pool.
Sources: buffer.md:826-838; buffer.md:855-872; buffer.md:1502-1505; buffer.md:5479-5483

## na-17
Answer: The command-line `--max-old-space-size` wins: it overrides `resourceLimits.maxOldGenerationSizeMb`. Separately, V8 options like `--max-old-space-size` are not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1148-1152; worker_threads.md:1180-1187

## na-18
Answer: It creates a race condition, because another process can change the file between the two calls. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated, and its callback breaks the usual convention by taking only a boolean.
Sources: fs.md:2728-2760

## na-19
Answer: By default, `os.availableParallelism() - 1` test files run at once (`--test-concurrency`). Yes, it changes: with `--experimental-test-isolation` set to `'none'`, the flag is ignored and concurrency is 1, and all test files run in the current process.
Sources: cli.md:2283-2286; test.md:1294-1297

## na-20
Answer: No. `basename` compares the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB anywhere.
Sources: none (searched the index, nothing found)

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL anywhere.
Sources: none (searched the index, nothing found)

## na-23
Answer: NOT DOCUMENTED. The docs give the type ({integer}) but no default. They say that when the limit is reached, Node closes the connection, or in cluster mode routes it to another worker unless `dropMaxConnection` is true. Since v21.0.0 a value of 0 drops all connections; before that, 0 meant Infinity.
Sources: net.md:612-631

## na-24
Answer: NOT DOCUMENTED. Node only documents a browser-compatible `WebSocket` client (added in v22.5.0). The closest server-side material is the `'upgrade'` event example, where an `http` server writes the 101 handshake by hand and echoes the socket. It is not a full WebSocket server.
Sources: http.md:4229-4236; http.md:769-808

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` options include no body size limit. Related options are `maxHeaderSize` (16 KiB), `requestTimeout` (300000 ms), `headersTimeout` (60000 ms) and `maxRequestsPerSocket` (0, meaning no limit).
Sources: http.md:3517-3577; http.md:1882-1891