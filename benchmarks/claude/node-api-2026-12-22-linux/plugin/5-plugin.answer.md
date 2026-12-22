## na-01
Answer: The default is 10 listeners per event. Adding more than 10 listeners to one event makes Node print a warning. It is not a hard cap: the emitter still accepts the extra listeners and writes a "possible EventEmitter memory leak" trace warning to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, where `Infinity` or `0` means unlimited, and this takes precedence over the global default. You can change it for all emitters with `events.defaultMaxListeners`, which throws a `RangeError` if the value is not a positive number.
Sources: events.md:1015-1024, events.md:1156-1172

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings, such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-243

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds) of inactivity after the last response is written; then the socket is destroyed. A value of 0 disables the keep-alive timeout. Changing the value only affects new connections.
Sources: http.md:1919-1933, https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). It can be set with `--max-http-header-size`, or overridden per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606, http.md:3757-3764, http.md:3838-3841

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one, and the default is 16384. Only one of `cost` and `N` may be given. A related limit: it is an error when roughly `128 * N * r > maxmem`, and `maxmem` defaults to 32 MiB.
Sources: crypto.md:5155-5167, crypto.md:5239-5251

## na-07
Answer: Exit code 9 (Invalid Argument). It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default highWaterMark is 65536 bytes (64 KiB). Object mode differs: its default is 16 (objects).
Sources: stream.md:3464-3468, stream.md:3973-3976

## na-09
Answer: The default is round-robin: the primary process accepts connections and spreads them across the workers, with some logic to avoid overloading one worker. It is not the same on every OS: round-robin is the default on all platforms except Windows. The other method is for the primary to create the listen socket and send it to the workers, which then accept connections directly. That method tends to spread load very unevenly in practice.
Sources: cluster.md:98-115

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and with strict mode on, an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Setting `strict: false` turns this off.
Sources: util.md:1509-1512, errors.md:2426-2427

## na-11
Answer: `'ax'`, which is like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending.
Sources: fs.md:8283-8295

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)`. You can also use `dns.resolve()` with rrtype `'CAA'`.
Sources: dns.md:611-615, dns.md:1301-1307, dns.md:437

## na-14
Answer: Port 21.
Sources: url.md:381-397

## na-15
Answer: `'iso-8859-2'`. This is listed among the encodings supported with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `allocUnsafe` uses the pre-allocated internal pool only when `size` is less than `Buffer.poolSize >>> 1`, which is the pool size divided by two and rounded down. Another passage says `allocUnsafe(size).fill(fill)` uses the pool if size is "less than or equal to half" of `poolSize`, so the docs are slightly inconsistent here. `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc` never uses the pool.
Sources: buffer.md:826-838, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins: if that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Also, V8 options such as `--max-old-space-size` are not supported in the Worker's own `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1175-1189

## na-18
Answer: Checking first creates a race condition, because other processes may change the file between the two calls. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback takes only a boolean, which does not match other Node callbacks.
Sources: fs.md:2728-2760

## na-19
Answer: The CLI (`--test-concurrency`) defaults to `os.availableParallelism() - 1` test files at once. Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1. In the `run()` API, `concurrency` defaults to `false`, meaning one file at a time; `true` means `os.availableParallelism() - 1`.
Sources: cli.md:2283-2286, test.md:1271-1281, test.md:1294-1297

## na-20
Answer: No. `basename` matches the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`. This happens even though Windows normally treats file names as case-insensitive.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. A search found no mention of GraphQL or MongoDB anywhere in the documents.
Sources: none

## na-22
Answer: NOT DOCUMENTED. A search found no mention of Kubernetes or PostgreSQL anywhere in the documents.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs list `server.maxConnections` as an integer with no default. When the limit is reached, Node closes the connection, or in cluster mode routes it to another worker unless `dropMaxConnection` is true. Since v21.0.0, setting it to 0 drops all connections; before that, 0 meant Infinity.
Sources: net.md:612-621, net.md:629-631

## na-24
Answer: NOT DOCUMENTED. The docs only cover a browser-compatible `WebSocket` client (added v22.5.0) and an HTTP `'upgrade'` event example that writes a raw 101 handshake and echoes the socket; they describe no built-in WebSocket server.
Sources: http.md:4236, http.md:725-767

## na-25
Answer: NOT DOCUMENTED. The docs give no default limit on request body size. They document related limits instead: headers (16 KiB) and `maxRequestsPerSocket` (default 0, no limit).
Sources: http.md:3757-3764, http.md:1882-1891