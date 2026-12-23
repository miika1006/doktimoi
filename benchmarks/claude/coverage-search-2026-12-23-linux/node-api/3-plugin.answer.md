## na-01
Answer: The default is 10 listeners for any single event. It is not a hard cap. The EventEmitter still accepts more listeners, but prints a "possible EventEmitter memory leak" trace warning to stderr (MaxListenersExceededWarning). You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. If you use both, `setMaxListeners(n)` takes precedence. Setting `defaultMaxListeners` to a value that is not a positive number throws a `RangeError`.
Sources: events.md:1150-1189; process.md:631-641

## na-02
Answer: The default backlog is 511 (not 512). The real queue length is decided by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:416-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Delays that are not integers are truncated to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: `keepAliveTimeout` defaults to 5000 ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:3546-3555; https.md:225-233

## na-05
Answer: The default is 16 KiB. You can change it with the `--max-http-header-size` CLI option, or per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606; http.md:3749-3764; http.md:3546-3555

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You can specify only one of `cost` and `N`.
Sources: crypto.md:5155-5164; crypto.md:5239-5248

## na-07
Answer: Exit code 9, Invalid Argument. It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4348-4356

## na-08
Answer: The default highWaterMark is 65536 bytes (64 KiB). Object mode differs: its default is 16. You can read and change these defaults with `stream.getDefaultHighWaterMark()` and `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3456-3481

## na-09
Answer: By default the primary process uses round-robin: it listens on the port, accepts new connections and hands them to workers in turn, with some built-in logic to avoid overloading a worker. This is not the same everywhere. Round-robin (`SCHED_RR`) is the default on every OS except Windows. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. The other policy, `SCHED_NONE`, leaves distribution to the operating system. The policy is effectively frozen once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
Sources: cluster.md:90-105; cluster.md:879-892

## na-10
Answer: Only when `strict` is `true`. In that case `util.parseArgs()` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION` for an argument that is not configured in `options`. Separately, it throws `ERR_PARSE_ARGS_UNEXPECTED_POSITIONAL` when a positional argument is given and `allowPositionals` is `false`. I did not verify the default value of `strict`.
Sources: errors.md:2405-2429

## na-11
Answer: `'ax'` works like `'a'` (append, creating the file if missing) but fails if the path exists. `'ax+'` is the same for reading and appending.
Sources: fs.md:8281-8300

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2262

## na-13
Answer: `dns.resolveCaa(hostname, callback)` returns them, and so does the promise version `dnsPromises.resolveCaa(hostname)`. Both resolve CAA records.
Sources: dns.md:611-615; dns.md:1293-1307

## na-14
Answer: Port 21. If you set the port to the scheme's default, `port` becomes the empty string.
Sources: url.md:370-398

## na-15
Answer: `'iso-8859-2'`.
Sources: util.md:1990-1991

## na-16
Answer: The shared pool is used only for small sizes. One passage says the size must be less than `Buffer.poolSize >>> 1` (half the pool, 4 KiB by default). Other passages say "less than or equal to half" `Buffer.poolSize`. `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc()` and `Buffer.allocUnsafeSlow()` never use the pool.
Sources: buffer.md:826-838; buffer.md:867-872; buffer.md:1496-1505; buffer.md:5477-5483

## na-17
Answer: `--max-old-space-size` wins. If it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1177-1184

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open. You should open, read or write the file directly and handle the error if it does not exist.
Sources: fs.md:2754-2770

## na-19
Answer: The test runner runs up to `os.availableParallelism() - 1` test files at once (set with `--test-concurrency`). Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1.
Sources: cli.md:2274-2286

## na-20
Answer: No. `basename` compares the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`. This holds even though Windows treats the two names as the same file.
Sources: path.md:91-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB anywhere; nearby search results were about module graphs and async hooks.
Sources: module.md:163-200; async_hooks.md:562-571; cli.md:1053-1067; packages.md:174-179

## na-22
Answer: NOT DOCUMENTED. Neither Kubernetes nor PostgreSQL appears in the documents; the only built-in database module they describe is SQLite (`node:sqlite`).
Sources: sqlite.md:377-386; https.md:632-704

## na-23
Answer: NOT DOCUMENTED. The `server.maxConnections` section gives the type `{integer}` but no default; it explains that at the threshold Node closes the connection (or routes it to another worker in cluster mode), and that since v21.0.0 a value of `0` drops all connections, where it used to mean `Infinity`.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The documents describe no built-in WebSocket server: they cover a browser-compatible `WebSocket` client (added v22.5.0, can be disabled with `--no-experimental-websocket`) and a low-level `'upgrade'` event example on an `http` server that writes a 101 handshake by hand and pipes the socket back.
Sources: http.md:4229-4236; http.md:725-787; cli.md:1718-1724

## na-25
Answer: NOT DOCUMENTED. The documents give no default request body size limit for `http.createServer`; the related limits they do give are `maxHeaderSize` (16 KiB default), `server.maxHeadersCount` (default 2000) and `server.maxRequestsPerSocket` (default 0, no limit).
Sources: http.md:1818-1826; http.md:1876-1891; http.md:3546-3555; http.md:3749-3764