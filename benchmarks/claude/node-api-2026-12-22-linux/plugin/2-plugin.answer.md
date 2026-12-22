## na-01
Answer: By default, an event can have up to 10 listeners before Node warns you. It is not a hard cap. The emitter still adds more listeners, but it prints a "possible EventEmitter memory leak" trace warning to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, which takes precedence. To change it for all emitters, set `events.defaultMaxListeners`. That change also affects emitters created before it, and a value that is not a positive number throws a `RangeError`.
Sources: events.md:1150-1182

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:402-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are cut down to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: The default `server.keepAliveTimeout` is 5000 ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket. New data resets the regular inactivity timeout (`server.timeout`). A value of 0 turns off the keep-alive timeout. Changing the value only affects new connections. `https.Server` has the same default.
Sources: http.md:1913-1933; https.md:225-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with the `--max-http-header-size` CLI option or with the `maxHeaderSize` option on a server or client request. It did change: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764; http.md:3553-3559; cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one, and the default is 16384. You can specify only one of `cost` and `N`. There is also a memory check: it is an error when roughly `128 * N * r > maxmem`, where `maxmem` defaults to 32 MiB.
Sources: crypto.md:5155-5168; crypto.md:5242-5244

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects. `stream.getDefaultHighWaterMark(objectMode)` returns these defaults.
Sources: stream.md:3464-3468; stream.md:3973-3981

## na-09
Answer: By default the cluster module uses round-robin (`SCHED_RR`). The primary process accepts connections and spreads them across the workers, with some logic to avoid overloading one worker. This is not the same on every OS: Windows is the exception and does not use round-robin by default. The other method is that the primary creates the listen socket and sends it to workers, which then accept connections directly. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The policy is fixed once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:98-109; cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Strict mode also throws when an argument does not match its configured `type`. If you set `strict: false`, unknown options do not throw.
Sources: util.md:1509-1512; errors.md:2418-2429

## na-11
Answer: The `'ax'` flag. It works like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag `x` (`O_EXCL`) might not work on network file systems.
Sources: fs.md:8286-8297; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200`, meaning write by owner. On Windows, only the write permission can be changed, and owner, group and others are not distinguished.
Sources: fs.md:2254-2257; fs.md:2294-2296

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve CAA records for the hostname.
Sources: dns.md:606-615; dns.md:1301-1307

## na-14
Answer: Port 21.
Sources: url.md:388-398

## na-15
Answer: `latin2` is an alias for `'iso-8859-2'`. It is listed under the encodings supported by default with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe(size)` uses the shared internal pool when `size` is less than or equal to half of `Buffer.poolSize`. `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc` never uses the pool.
Sources: buffer.md:832-838; buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options such as `--max-old-space-size` are not supported in the Worker's own `execArgv`.
Sources: worker_threads.md:1148-1152; worker_threads.md:1180-1182

## na-18
Answer: It creates a race condition, because another process may change the file between the check and the open, read or write call. The docs say to open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated; the docs recommend `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2728; fs.md:2754-2782

## na-19
Answer: The test runner CLI runs up to `os.availableParallelism() - 1` test files at once by default (`--test-concurrency`). Yes, it changes when isolation is off: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1. The default isolation is `'process'`.
Sources: cli.md:2274-2286; test.md:1294-1297

## na-20
Answer: No. `basename` compares the suffix case-sensitively, even on Windows. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs give no default for `server.maxConnections`. They describe what happens when the limit is reached: without cluster mode the connection is closed; in cluster mode it goes to another worker unless `server.dropMaxConnection` is `true`. Since v21.0.0, a value of 0 drops all connections; before that, 0 meant Infinity.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. The docs describe the global `WebSocket` (added in v22.5.0) only as a browser-compatible implementation, with no server API. The closest they come is an `http` example that handles the `'upgrade'` event and writes a raw `101 Web Socket Protocol Handshake` response on the socket.
Sources: http.md:4229-4236; http.md:706-808

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` options list no default request body size limit. The related defaults they do give are `maxHeaderSize` of 16384 bytes for headers and `maxRequestsPerSocket` of 0 (no limit).
Sources: http.md:3517-3559; http.md:1876-1891