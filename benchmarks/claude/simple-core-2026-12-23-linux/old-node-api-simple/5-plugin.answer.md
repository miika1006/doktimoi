## na-01
Answer: By default you can register 10 listeners for any single event. It is not a hard cap: the EventEmitter still accepts more listeners, but it prints a "possible EventEmitter memory leak" warning (`MaxListenersExceededWarning`) to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. Setting `defaultMaxListeners` to anything other than a positive number throws a `RangeError`. If both are set, `setMaxListeners(n)` takes precedence.
Sources: events.md:1150-1172, events.md:1194-1201, process.md:631-641

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:416-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. If you leave the delay out, it defaults to 1.
Sources: timers.md:234-245

## na-04
Answer: `keepAliveTimeout` defaults to 5000 ms. That is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:3546-3555

## na-05
Answer: The default is 16 KiB. You can change it with `--max-http-header-size` or the per-server/per-request `maxHeaderSize` option. It did change: v13.13.0 raised the default from 8 KiB to 16 KiB. Earlier, in v11.4.0/v10.15.0, the `http_parser` maximum was set to 8 KiB.
Sources: cli.md:1594-1606, http.md:3749-3764, errors.md:3287-3304

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You may specify only one of `cost` and `N`.
Sources: crypto.md:5155-5164, crypto.md:5239-5248

## na-07
Answer: Exit code 9 (Invalid Argument). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4348-4356

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object-mode streams differ: their default is 16 objects. You can change the defaults with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3456-3481, stream.md:3597-3605, stream.md:3973-3981

## na-09
Answer: By default the cluster module uses round-robin (`SCHED_RR`): the primary process listens on the port, accepts connections and spreads them across the workers. This is the default on every OS except Windows. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. The other policy, `SCHED_NONE`, leaves distribution to the OS. The setting is effectively frozen once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
Sources: cluster.md:879-892, cluster.md:90-105

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and with strict on, an argument that isn't configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Strict mode also throws when a value doesn't match the configured `type`. Set `strict: false` to avoid the error.
Sources: util.md:1509-1516, errors.md:2418-2429

## na-11
Answer: `'ax'`, which works like `'a'` but fails if the path exists. `'ax+'` is the read-and-append version, and it also fails if the path exists.
Sources: fs.md:8281-8300

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2254-2262

## na-13
Answer: `dns.resolveCaa()`. The promises API version is `dnsPromises.resolveCaa()`. Both match rrtype `'CAA'`.
Sources: dns.md:432-437, dns.md:1194-1199

## na-14
Answer: 21.
Sources: url.md:391-410

## na-15
Answer: `'iso-8859-2'`. This is listed in the table of encodings supported by default with full ICU data.
Sources: util.md:1990-1991

## na-16
Answer: `Buffer.allocUnsafe()` takes memory from the pre-allocated internal pool only when `size` is less than `Buffer.poolSize >>> 1` (half of `Buffer.poolSize`, rounded down). The general section puts it as "less than or equal to half" and says such buffers *may* come from the pool. `allocUnsafeSlow()` never uses the pool. The default pool size does not appear in the passages I read.
Sources: buffer.md:826-838, buffer.md:5477-5483

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options such as `--max-old-space-size` are not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1177-1184, worker_threads.md:1143-1150

## na-18
Answer: It creates a race condition, because other processes may change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it doesn't exist. The same advice applies to `fs.access()`.
Sources: fs.md:2754-2770, fs.md:1984-1996

## na-19
Answer: By default the test runner runs `os.availableParallelism() - 1` test files at once; `--test-concurrency` changes that number. Yes, it changes without isolation: with `--experimental-test-isolation=none`, the concurrency flag is ignored and concurrency is 1. The default isolation mode is `'process'`.
Sources: cli.md:2274-2286, cli.md:1129-1141

## na-20
Answer: No. `basename` compares the suffix case-sensitively even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:91-109

## na-21
Answer: NOT DOCUMENTED. The documentation doesn't mention GraphQL or MongoDB at all.
Sources: none (I searched the whole corpus and found no match)

## na-22
Answer: NOT DOCUMENTED. The documentation doesn't mention Kubernetes or PostgreSQL at all.
Sources: none (I searched the whole corpus and found no match)

## na-23
Answer: NOT DOCUMENTED. The docs say `server.maxConnections` is an integer, but they give no default. When the threshold is reached, Node closes the connection, or in cluster mode routes it to another worker unless `dropMaxConnection` is set. Since v21.0.0, a value of 0 drops all connections; before that, 0 was treated as Infinity.
Sources: net.md:601-631, net.md:299-309

## na-24
Answer: NOT DOCUMENTED. Node documents a browser-compatible `WebSocket` *client* (a stable global since v22.4.0), but nothing for a server. The closest thing is the `http` `'upgrade'` event example, which writes a raw 101 handshake to the socket and echoes data back. It does not implement the WebSocket protocol.
Sources: globals.md:1150-1168, http.md:4229-4236, http.md:725-787

## na-25
Answer: NOT DOCUMENTED. The docs give no default request body size limit for `http.createServer`. They only document limits on headers (`maxHeaderSize`, 16 KiB by default) and say a `Content-Length` header can be used to limit a response body.
Sources: http.md:3546-3555, http.md:426-435, http.md:3749-3764