## na-01
Answer: The default is 10 listeners for any single event (`events.defaultMaxListeners`). It is not a hard cap. The emitter still lets you add more listeners, but it prints a trace warning to stderr about a "possible EventEmitter memory leak". You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`, which must be a positive number or a `RangeError` is thrown. The `--trace-warnings` flag shows the stack trace for the warning.
Sources: events.md:1156-1172, events.md:1194-1195

## na-02
Answer: The `backlog` defaults to 511 (not 512). The OS decides the real queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are cut down to an integer. The default `delay` is 1.
Sources: timers.md:234-243

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds) of inactivity after the last response is written, and then the socket is destroyed. If new data arrives first, the regular `server.timeout` restarts. A value of 0 turns the keep-alive timeout off. A changed value only applies to new connections.
Sources: http.md:1919-1933, https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can set it with `--max-http-header-size`, or per server or request with the `maxHeaderSize` option, and `http.maxHeaderSize` reads it. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606, http.md:3757-3764, http.md:3838-3841

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one, and the default is 16384. You may give only one of `cost` and `N`. A related limit: it is an error when roughly `128 * N * r > maxmem` (default `maxmem` is 32 × 1024 × 1024). The full option list is under `scryptSync`, and `crypto.scrypt` uses the same text.
Sources: crypto.md:5155-5160, crypto.md:5242-5252

## na-07
Answer: Exit code 9 (Invalid Argument). It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: there the default is 16 objects. `stream.getDefaultHighWaterMark(objectMode)` returns these values.
Sources: stream.md:3464-3468, stream.md:3973-3976

## na-09
Answer: By default the cluster module uses round-robin (`SCHED_RR`): the primary process accepts connections and spreads them across the workers. This is not the same on every OS. Round-robin is the default everywhere except Windows, which leaves distribution to the operating system. The other method is for the primary to send the listen socket to workers so they accept connections directly. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles well. You can also set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` variable (`'rr'` or `'none'`).
Sources: cluster.md:98-109, cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an argument that is not set up in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. If you set `strict: false`, it does not throw.
Sources: util.md:1509-1512, errors.md:2426-2427

## na-11
Answer: `'ax'` works like `'a'` (append) but fails if the path exists. `'ax+'` does the same for read and append. The exclusive `x` flag (`O_EXCL`) might not work with network file systems.
Sources: fs.md:8286-8294, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both return an array of CAA records, for example `{critical: 0, iodef: ...}`.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: Port 21.
Sources: url.md:381-398

## na-15
Answer: `'iso-8859-2'`. This is listed under the encodings supported with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe(size)` uses the shared internal pool when `size` is less than or equal to half of `Buffer.poolSize`. `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc` never uses the pool.
Sources: buffer.md:832-838, buffer.md:1502-1505

## na-17
Answer: The `--max-old-space-size` command-line argument wins. If it is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note also that V8 options such as `--max-old-space-size` are not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1175-1182

## na-18
Answer: It creates a race condition, because another process may change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback takes only one boolean, unlike other Node callbacks.
Sources: fs.md:2728, fs.md:2745-2758

## na-19
Answer: By default the CLI runs `os.availableParallelism() - 1` test files at the same time (`--test-concurrency`). Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is one. The default isolation is `'process'`, which runs each file in its own child process.
Sources: cli.md:2283-2286, test.md:1294-1297

## na-20
Answer: No. `basename` compares the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:94-106

## na-21
Answer: NOT DOCUMENTED. The documents never mention GraphQL or MongoDB.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents never mention Kubernetes or PostgreSQL.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The documents give no default. They say what happens when the limit is reached (the connection is closed, or in cluster mode sent to another worker unless `dropMaxConnection` is true). Since v21.0.0, setting it to 0 drops all connections; before that, 0 meant Infinity.
Sources: net.md:612-621

## na-24
Answer: NOT DOCUMENTED. The documents describe a browser-compatible `WebSocket` client (added in v22.5.0). They also show a low-level example that handles the HTTP `'upgrade'` event and writes a raw 101 handshake on the socket, but they do not describe a built-in WebSocket server.
Sources: http.md:4229-4236, http.md:769-808

## na-25
Answer: NOT DOCUMENTED. The documents give no default request body size limit for `http.createServer`. Related limits they do give are the 16 KiB header limit (`maxHeaderSize`) and `maxRequestsPerSocket` (default 0, meaning no limit).
Sources: http.md:3757-3764, http.md:1882-1891