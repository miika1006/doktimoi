## na-01
Answer: By default you can register 10 listeners for a single event. This is not a hard cap. Node still lets you add more listeners, but it prints a "possible EventEmitter memory leak" warning to stderr (`MaxListenersExceededWarning`). You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. If you set the latter to a value that is not a positive number, a `RangeError` is thrown. `setMaxListeners` takes precedence over `defaultMaxListeners`.
Sources: events.md:1150-1201

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:415-424

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: The default `keepAliveTimeout` is 5000 ms (5 seconds). That is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:3546-3552; https.md:225-233

## na-05
Answer: The default is 16 KiB. It changed in v13.13.0, when it was raised from 8 KiB to 16 KiB. You can change it with `--max-http-header-size`, or per server or request with the `maxHeaderSize` option.
Sources: cli.md:1594-1606; http.md:3749-3764

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You may specify only one of `cost` and `N`.
Sources: crypto.md:5155-5164; crypto.md:5239-5248

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16. You can read and change the defaults with `stream.getDefaultHighWaterMark` and `stream.setDefaultHighWaterMark`.
Sources: stream.md:3456-3481

## na-09
Answer: By default it uses round-robin: the primary process accepts connections and spreads them across the workers. This is not the same on every OS. Round-robin (`SCHED_RR`) is the default everywhere except Windows. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. The other policy, `SCHED_NONE`, leaves distribution to the OS. The setting is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:879-892; cluster.md:90-105

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. If you set `strict: false`, it does not throw.
Sources: util.md:1509-1512; errors.md:2418-2429

## na-11
Answer: `'ax'` works like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading and appending.
Sources: fs.md:8281-8294

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200`.
Sources: fs.md:2254-2258

## na-13
Answer: `dns.resolveCaa()`, or `dnsPromises.resolveCaa()` in the promises API. It resolves `CAA` records, which corresponds to `rrtype` `'CAA'`.
Sources: dns.md:611-615; dns.md:1293-1307; dns.md:432-437

## na-14
Answer: 21.
Sources: url.md:391-399

## na-15
Answer: `'iso-8859-2'`.
Sources: util.md:1990-1991

## na-16
Answer: The documents state the condition two ways:
- The `Buffer.allocUnsafe` section says it uses the pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool, 4 KiB with the default size).
- Another section says allocations "may" come from the pool when the size is less than or equal to half the pool size.

`Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.allocUnsafeSlow()` never uses the pool.
Sources: buffer.md:826-830; buffer.md:867-869; buffer.md:1496-1505; buffer.md:5477-5483

## na-17
Answer: `--max-old-space-size` wins. If it is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1177-1182

## na-18
Answer: It creates a race condition, because other processes can change the file between the two calls. Open, read or write the file directly and handle the error if it does not exist (for example, `EEXIST` when opening with `'wx'`).
Sources: fs.md:2754-2816

## na-19
Answer: By default it runs `os.availableParallelism() - 1` files at once (`--test-concurrency`). Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1. The default isolation mode is `'process'`.
Sources: cli.md:2274-2286; cli.md:1129-1141; test.md:1294-1297

## na-20
Answer: No. `basename` compares the suffix case-sensitively, even on Windows. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:91-106

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The documents describe what happens when the `maxConnections` threshold is reached:
- Outside cluster mode, the connection is closed.
- In cluster mode, it is routed to another worker, unless `dropMaxConnection` is `true`.

Since v21.0.0, setting it to 0 drops all connections (before that, 0 meant Infinity). No default value is stated.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The documents only describe `WebSocket` (added in v22.5.0) as "a browser-compatible implementation" of the WebSocket API. They give no built-in way to create a WebSocket server.
Sources: http.md:4229-4236

## na-25
Answer: NOT DOCUMENTED. The documents give limits for headers (16 KiB by default, 2000 headers by default), but none for request body size.
Sources: http.md:3749-3764; http.md:1818-1826; http.md:426-435