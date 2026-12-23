## na-01
Answer: The default is 10 listeners per event (`events.defaultMaxListeners`). It is not a hard limit. You can keep adding listeners, but Node prints a "possible EventEmitter memory leak" trace warning (`MaxListenersExceededWarning`) to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, which takes precedence over the global default. You can change it for all emitters through `events.defaultMaxListeners`, which also affects emitters created before the change. Setting it to a value that is not a positive number throws a `RangeError`.
Sources: events.md:1150-1172, events.md:1194-1201, process.md:631-641

## na-02
Answer: The backlog defaults to 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:416-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: 5000 ms (5 seconds) by default (`keepAliveTimeout` / `server.keepAliveTimeout`). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:3546-3555, https.md:225-233

## na-05
Answer: The default is 16 KiB (`http.maxHeaderSize`). You can change it with `--max-http-header-size`, or override it per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764, cli.md:1594-1606, http.md:3546-3555

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You may specify only one of `cost` and `N`.
Sources: crypto.md:5155-5164, crypto.md:5239-5248

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4348-4356

## na-08
Answer: The default highWaterMark is 65536 bytes (64 KiB). Object mode differs: its default is 16. You can read and change the defaults with `stream.getDefaultHighWaterMark` and `stream.setDefaultHighWaterMark`.
Sources: stream.md:3456-3481

## na-09
Answer: The default is round-robin (`cluster.SCHED_RR`) on every OS except Windows, where the OS distributes connections (`SCHED_NONE`). Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles without a large performance hit. The policy is global and is effectively frozen once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
Sources: cluster.md:879-892

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1514, errors.md:2418-2429

## na-11
Answer: `'ax'`, which works like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending.
Sources: fs.md:8281-8300

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2254-2262

## na-13
Answer: `dns.resolveCaa()`, also available as `resolver.resolveCaa()`.
Sources: dns.md:119-130

## na-14
Answer: 21. If you set the port to the scheme's default, `port` becomes the empty string.
Sources: url.md:370-410

## na-15
Answer: `'iso-8859-2'`. `latin2` is one of its aliases.
Sources: util.md:1990-1991

## na-16
Answer: `Buffer.poolSize` defaults to 8192 bytes, and you can change it. `allocUnsafe` uses the pool only for small sizes, but the documents give the boundary two ways:
- buffer.md:826-830 and 867-872 say "less than `Buffer.poolSize >>> 1`", which is 4 KiB with the default pool.
- buffer.md:832-838 and 5477-5483 say "less than or equal to half" of `poolSize`.

`allocUnsafeSlow` and `Buffer.alloc` never use the pool.
Sources: buffer.md:1496-1505, buffer.md:826-838, buffer.md:867-872, buffer.md:5477-5483

## na-17
Answer: `--max-old-space-size` wins. If the command-line flag is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1177-1184

## na-18
Answer: It creates a race condition, because another process can change the file's state between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist.
Sources: fs.md:2754-2770

## na-19
Answer: By default it runs `os.availableParallelism() - 1` files at once. If `--experimental-test-isolation` is `'none'`, `--test-concurrency` is ignored and concurrency is 1.
Sources: cli.md:2274-2286

## na-20
Answer: No. `basename` matches the suffix case-sensitively, even on Windows: `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:91-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB (no search hits).
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL; the only built-in database module documented is SQLite (`node:sqlite`).
Sources: sqlite.md:377-386

## na-23
Answer: NOT DOCUMENTED. The docs give no default value. They say it is an integer and describe what happens at the threshold: outside cluster mode the connection is closed; in cluster mode it is routed to another worker unless `dropMaxConnection` is true. Since v21.0.0, 0 drops all connections, where it used to mean Infinity.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The docs do not describe a built-in WebSocket server. They give:
- a browser-compatible `WebSocket` client global (added in v22.5.0; you can disable it with `--no-experimental-websocket`);
- an `http` `'upgrade'` event example that writes a 101 handshake by hand and echoes the raw socket.
Sources: http.md:4229-4236, http.md:725-787, cli.md:1718-1724

## na-25
Answer: NOT DOCUMENTED. The docs give no default request-body size limit for `http.createServer`. The limits they do document are header limits: `maxHeaderSize` (16 KiB) and `maxHeadersCount` (2000).
Sources: http.md:3546-3555, http.md:1818-1826, http.md:3749-3764