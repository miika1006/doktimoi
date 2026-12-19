## na-01
Answer: By default you can register up to 10 listeners for any single event. It is not a hard cap: Node still adds more listeners but prints a "possible EventEmitter memory leak" warning (`MaxListenersExceededWarning`) to stderr. You can raise the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. The value must be a positive number, otherwise a `RangeError` is thrown. `setMaxListeners(n)` takes precedence over `events.defaultMaxListeners`.
Sources: events.md:1156-1182, events.md:1194-1201

## na-02
Answer: The default backlog is 511 (not 512). The actual queue length is decided by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: By default it waits 5000 ms (5 seconds) for more incoming data after it finishes writing the last response, then destroys the socket. You can change this with `keepAliveTimeout` / `server.keepAliveTimeout`.
Sources: http.md:3548-3552, https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes), set by `--max-http-header-size` and overridable per server or request with `maxHeaderSize`. Yes, it changed: in v13.13.0 the default rose from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606, http.md:3553-3556, http.md:3838-3841

## na-06
Answer: `cost` (alias `N`; specify only one of them) must be a power of two greater than one. The default is 16384.
Sources: crypto.md:5242-5247

## na-07
Answer: Exit code 9 (Invalid Argument). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 (objects).
Sources: stream.md:3464-3468, stream.md:3973-3976

## na-09
Answer: The default is round-robin: the primary process accepts connections and spreads them across the workers. It is not the same on every OS, because Windows does not use round-robin by default. The other approach is for the primary to create the listen socket and send it to workers, which then accept connections directly. In practice that approach tends to distribute load very unevenly.
Sources: cluster.md:98-115

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and with it `parseArgs` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION` for an argument that is not configured in `options`. With `strict: false` it does not throw.
Sources: util.md:1509-1515, errors.md:2426-2427

## na-11
Answer: `'ax'`: like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive `x` flag (`O_EXCL`) may not work on network file systems.
Sources: fs.md:8286-8295, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner). On Windows only the write permission can be changed, and owner, group and others are not distinguished.
Sources: fs.md:2254-2257, fs.md:2294-2296

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both return CAA records such as `{critical: 0, iodef: ...}` / `{critical: 128, issue: ...}`.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: Port 21. Setting the port to the scheme's default makes `url.port` the empty string.
Sources: url.md:381-396

## na-15
Answer: `'iso-8859-2'`. `latin2` is one of its aliases, listed under encodings supported with full ICU data.
Sources: util.md:1988-1991

## na-16
Answer: `Buffer.allocUnsafe(size)` uses the internal pool when `size` is less than or equal to half of `Buffer.poolSize`. `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc` never uses the pool.
Sources: buffer.md:832-838, buffer.md:1502-1505

## na-17
Answer: The command-line `--max-old-space-size` wins: it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options like `--max-old-space-size` are not supported inside a Worker's `execArgv`.
Sources: worker_threads.md:1180-1182, worker_threads.md:1148-1152

## na-18
Answer: Checking first creates a race condition, because another process can change the file between the check and the `open`/`readFile`/`writeFile` call. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback has an unusual signature with no `err` argument.
Sources: fs.md:2728, fs.md:2745-2758

## na-19
Answer: By default the test runner CLI runs `os.availableParallelism() - 1` test files at once (controlled by `--test-concurrency`). If `--experimental-test-isolation` is set to `'none'`, the flag is ignored and concurrency is 1.
Sources: cli.md:2283-2286

## na-20
Answer: No. `basename` compares the suffix case-sensitively, even on Windows: `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. The documents have no mention of GraphQL or MongoDB.
Sources: none (searching the whole corpus for these terms returned nothing)

## na-22
Answer: NOT DOCUMENTED. The documents have no mention of Kubernetes or PostgreSQL.
Sources: none (searching the whole corpus for these terms returned nothing)

## na-23
Answer: NOT DOCUMENTED. The docs give `server.maxConnections` as an integer with no default value. When the threshold is reached, Node closes the connection outside cluster mode, or routes it to another worker in cluster mode unless `server.dropMaxConnection` is `true`, and emits `'drop'`.
Sources: net.md:612-621, net.md:629-631, net.md:307-310

## na-24
Answer: NOT DOCUMENTED. The docs only mention a browser-compatible `WebSocket` client (added in v22.5.0) and an example of handling the HTTP `'upgrade'` event with a raw socket. There is no built-in WebSocket server API.
Sources: http.md:4229-4236, http.md:725-767

## na-25
Answer: NOT DOCUMENTED. The docs give no default limit on request body size for `http.createServer`; they only document related limits such as `maxHeaderSize` (16 KiB) and `maxRequestsPerSocket` (default 0, no limit).
Sources: http.md:3553-3556, http.md:1882-1891