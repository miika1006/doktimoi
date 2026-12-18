## na-01
Answer: By default an `EventEmitter` prints a warning once more than 10 listeners are added for a single event. This is not a hard cap. The emitter still accepts more listeners, but it writes a "possible EventEmitter memory leak" trace warning to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`; `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, which throws a `RangeError` if the value is not a positive number. `setMaxListeners` takes precedence over `defaultMaxListeners`. The `--trace-warnings` flag shows the stack trace for the warning.
Sources: events.md:1015-1024, events.md:1156-1182, events.md:1194-1195

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:404-447

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. The default delay is 1. Non-integer delays are truncated to an integer.
Sources: timers.md:234-248

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds) of inactivity after the last response is written; then the socket is destroyed. A value of 0 disables the keep-alive timeout. Changing the value only affects new connections. HTTPS uses the same default.
Sources: http.md:1919-1933, http.md:3548-3552, https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with the `--max-http-header-size` CLI option, or per server or per request with the `maxHeaderSize` option. Whether this default ever changed is not documented: the documents only give the current 16 KiB value.
Sources: http.md:3757-3764, http.md:3553-3556, http.md:3838-3841, cli.md:1606

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You may specify only one of `cost` or `N`. It is an error when roughly `128 * N * r > maxmem`, where `maxmem` defaults to 32 × 1024 × 1024.
Sources: crypto.md:5242-5256, crypto.md:5155-5160

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4325-4363

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 (objects). This applies to both Readable and Writable streams, and `stream.getDefaultHighWaterMark(objectMode)` returns the default.
Sources: stream.md:3464-3468, stream.md:3597-3600, stream.md:3973-3976

## na-09
Answer: The default is round-robin: the primary process listens on the port, accepts new connections and spreads them across workers, with some built-in logic to avoid overloading a worker. This is the default on every platform except Windows. The other approach is for the primary to create the listen socket and send it to workers, which then accept connections directly. In practice that approach often gives very unbalanced distribution.
Sources: cluster.md:94-136

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared argument throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. It also throws when an argument does not match its configured `type`. With `strict: false` it does not throw. `allowPositionals` defaults to `false` when `strict` is true, and to `true` otherwise.
Sources: util.md:1509-1515, errors.md:2426-2429

## na-11
Answer: The `'ax'` flag: like `'a'` (append), but it fails if the path exists.
Sources: fs.md:8289

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2260

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It returns an array of certification authority authorization (CAA) records, for example `{critical: 0, iodef: ...}`.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: 21. If the port is set to the scheme's default, `url.port` becomes the empty string.
Sources: url.md:381-393

## na-15
Answer: `'iso-8859-2'`. `latin2` is listed as one of its aliases in the table of encodings supported with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: The pool is used only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). A later passage on `.fill()` says "less than or equal to half" `Buffer.poolSize`, so the two passages differ on the exact boundary. `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Separately, V8 options such as `--max-old-space-size` are not supported in the Worker's own `execArgv`.
Sources: worker_threads.md:1180-1182, worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition: another process can change the file between the check and the `open`/`readFile`/`writeFile` call. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists()` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback has an inconsistent signature: a single boolean and no `err` argument.
Sources: fs.md:2728-2784

## na-19
Answer: For the CLI, `--test-concurrency` defaults to `os.availableParallelism() - 1` test files at once. Yes, it changes without isolation: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1. In the `run()` API, `concurrency` defaults to `false` (one file at a time), `true` means `os.availableParallelism() - 1`, and `isolation` defaults to `'process'`.
Sources: cli.md:2283-2286, test.md:1271-1297

## na-20
Answer: No. `basename` matches the suffix case-sensitively, even though Windows usually treats file names as case-insensitive. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents have no matches for GraphQL or MongoDB.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents have no matches for Kubernetes or PostgreSQL.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The documents say what happens when the `server.maxConnections` threshold is reached: outside cluster mode the connection is closed and a `'drop'` event is emitted; in cluster mode it is routed to another worker unless `dropMaxConnection` is true. They give no default value.
Sources: net.md:612-621, net.md:629-631, net.md:307-317

## na-24
Answer: NOT DOCUMENTED. The documents have no built-in WebSocket server API. They list only a browser-compatible `WebSocket` (client) implementation and the `http.Server` `'upgrade'` event. Their example handles that event by writing a `101` handshake to the raw socket and echoing data back, which is not a full WebSocket server.
Sources: http.md:4229-4236, http.md:1648-1662, http.md:712-767

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` options do not include a request body size limit. The related limits documented are `maxHeaderSize` (16 KiB), `requestTimeout` (300000 ms), `headersTimeout` (60000 ms) and `maxRequestsPerSocket` (0, no limit).
Sources: http.md:3517-3571, http.md:1882-1891