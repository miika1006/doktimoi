## na-01
Answer: The default is 10 listeners per event. It is not a hard cap: Node still adds more listeners, but prints a trace warning to stderr about a "possible EventEmitter memory leak". You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. If that value is not a positive number, a `RangeError` is thrown. The `--trace-warnings` flag shows the stack trace for the warning.
Sources: events.md:1156-1172, events.md:1194-1195

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket. A value of 0 turns the keep-alive timeout off. Changing the value only affects new connections.
Sources: http.md:1919-1933, https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes), set by `--max-http-header-size`. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB. On the client side, `http.request` can override it with the `maxHeaderSize` option, which also defaults to 16384.
Sources: cli.md:1594-1606, http.md:3838-3841

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You can give only one of `cost` and `N`. It is an error when roughly `128 * N * r > maxmem`, and `maxmem` defaults to 32 * 1024 * 1024.
Sources: crypto.md:5155-5168, crypto.md:5242-5244

## na-07
Answer: Exit code 9 (Invalid Argument). It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects. `stream.getDefaultHighWaterMark(objectMode)` returns the default for either case.
Sources: stream.md:3464-3468, stream.md:3973-3976

## na-09
Answer: The default is round-robin (`SCHED_RR`): the primary process accepts new connections and spreads them across the workers, with some logic to avoid overloading one worker. This is not the same on every OS. Round-robin is the default everywhere except Windows, which leaves distribution to the OS (`SCHED_NONE`). The policy can also be set with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). It is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:98-105, cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode `util.parseArgs` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION` for any argument not configured in `options`. With `strict: false` it does not throw for unknown options.
Sources: util.md:1509-1512, errors.md:2426-2427

## na-11
Answer: `'ax'` (append; fails if the path exists). `'ax+'` does the same but also opens for reading. The exclusive `x` flag (`O_EXCL`) may not work on network file systems.
Sources: fs.md:8283-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200`.
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` with promises. Both resolve CAA records.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: Port 21. If you set the port to the scheme's default, `url.port` becomes an empty string.
Sources: url.md:381-397

## na-15
Answer: `'iso-8859-2'`. This alias is listed among the encodings supported by default with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe(size)` uses the shared internal pool when `size` is less than or equal to half of `Buffer.poolSize`. `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc(size, fill)` never uses the pool.
Sources: buffer.md:832-838, buffer.md:1502-1505

## na-17
Answer: The `--max-old-space-size` command-line argument wins: if it is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Also, V8 options such as `--max-old-space-size` are not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1175-1182

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open/read/write. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()` instead), and its callback breaks the usual err-first pattern.
Sources: fs.md:2728, fs.md:2745-2758

## na-19
Answer: By default, `os.availableParallelism() - 1` test files run at once (set with `--test-concurrency`). Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1.
Sources: cli.md:2274-2286

## na-20
Answer: No. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`, because the suffix is compared case-sensitively even on Windows.
Sources: path.md:79-104

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB at all.
Sources: none (searched the full index)

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL at all.
Sources: none (searched the full index)

## na-23
Answer: NOT DOCUMENTED. The documents give no default value. They only say that when the number of connections reaches the threshold, Node closes the connection (outside cluster mode) or routes it to another worker (in cluster mode, unless `server.dropMaxConnection` is `true`). Since v21.0.0, a value of 0 drops all incoming connections; before that, 0 meant Infinity.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. There is no built-in WebSocket server API. The docs only describe a browser-compatible `WebSocket` client (added in v22.5.0) and an example where an HTTP server handles the `'upgrade'` event by writing a 101 handshake to the raw socket.
Sources: http.md:4229-4237, http.md:706-767

## na-25
Answer: NOT DOCUMENTED. The documents give no default limit on request body size. They only describe header limits (`--max-http-header-size`, 16 KiB; `maxHeadersCount`, 2000) and the `Content-Length` behavior.
Sources: http.md:1072-1074, http.md:401-435, cli.md:1594-1606