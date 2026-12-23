## na-01
Answer: By default, an `EventEmitter` allows 10 listeners for any single event before it warns. You can change this per emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. A per-emitter `setMaxListeners` takes precedence over the global default, and a non-positive value for `defaultMaxListeners` throws a `RangeError`. It is not a hard cap: you can keep adding listeners, but Node writes a "possible EventEmitter memory leak" trace warning to stderr.
Sources: events.md:1150-1172

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. If you leave the delay out, it defaults to 1.
Sources: timers.md:234-245

## na-04
Answer: The default `keepAliveTimeout` is 5000 ms (5 seconds). This is how long the server waits for more data after it finishes writing the last response before it destroys the socket. You can change it with the `keepAliveTimeout` option of `http.createServer` or the `server.keepAliveTimeout` property. HTTPS servers have the same default.
Sources: http.md:1913-1919; http.md:3548-3552; https.md:225-231

## na-05
Answer: The default limit is 16 KiB (16384 bytes). You can configure it with the `--max-http-header-size` CLI option, or override it per server or client request with the `maxHeaderSize` option. It did change: v13.13.0 raised the default from 8 KiB to 16 KiB.
Sources: http.md:3757-3764; cli.md:1594-1606; http.md:3838-3841

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one, and the default is 16384. Only one of `cost` or `N` may be given. It is also an error if approximately `128 * N * r > maxmem`, where `maxmem` defaults to 32 * 1024 * 1024.
Sources: crypto.md:5155-5168

## na-07
Answer: Exit code 9 (Invalid Argument). It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode is different: its default is 16 objects. You can change the defaults with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3456-3481

## na-09
Answer: By default, cluster uses round-robin: the primary process accepts connections and spreads them across workers, with some logic to avoid overloading a worker. This is the default on every platform except Windows. The other method is for the primary to create the listen socket and send it to workers, which then accept connections directly. In practice that method can be very unbalanced.
Sources: cluster.md:98-115

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Strict mode also throws for values that don't match the configured `type`. Set `strict: false` to stop these errors.
Sources: util.md:1509-1512; errors.md:2426-2427

## na-11
Answer: `'ax'`: like `'a'` (append, create if missing) but fails if the path exists. `'ax+'` does the same for read and append. The exclusive flag may not work on network file systems.
Sources: fs.md:8283-8295; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)` returns them, and the promise version is `dnsPromises.resolveCaa(hostname)`. Both resolve CAA (certification authority authorization) records.
Sources: dns.md:606-615; dns.md:1301-1307

## na-14
Answer: Port 21. If you set the port to the scheme's default, `url.port` becomes an empty string.
Sources: url.md:381-401

## na-15
Answer: `'latin2'` is an alias for `'iso-8859-2'`. It is listed under the encodings supported with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `allocUnsafe` uses the pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). `Buffer.poolSize` defaults to 8192 bytes. The same section also says the pool is used when `size` is less than or equal to half of `poolSize`, so the docs are inconsistent at exactly half. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838; buffer.md:1496-1502

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Separately, V8 options like `--max-old-space-size` are not supported in a Worker's `execArgv`.
Sources: worker_threads.md:1180-1182; worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open, read or write. Open, read or write the file directly and handle the error if it doesn't exist. Also, `fs.exists` is deprecated (use `fs.stat()` or `fs.access()`), and its callback has an unusual signature: one boolean and no `err` argument.
Sources: fs.md:2728; fs.md:2745-2758

## na-19
Answer: By default, the test runner runs `os.availableParallelism() - 1` test files at once (`--test-concurrency`). If isolation is set to `'none'` (`--experimental-test-isolation=none`), the flag is ignored and concurrency is 1, with all files running in the current process. The default isolation is `'process'`, where each file runs in its own child process.
Sources: cli.md:2274-2286; test.md:1294-1297

## na-20
Answer: No. `basename` compares the suffix case-sensitively even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:96-106

## na-21
Answer: NOT DOCUMENTED. A search for GraphQL and MongoDB found no matching passages in the documentation.
Sources: none

## na-22
Answer: NOT DOCUMENTED. A search for Kubernetes and PostgreSQL found no matching passages in the documentation.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs say `server.maxConnections` is an integer, and that when the threshold is reached Node closes new connections, or in cluster mode routes them to another worker. Since v21.0.0, a value of 0 drops all connections (it used to mean Infinity). No default value is stated.
Sources: net.md:601-621; net.md:307-317

## na-24
Answer: NOT DOCUMENTED. The docs only describe a browser-compatible `WebSocket` client (added in v22.5.0) and the HTTP `'upgrade'` event, which has an example of a manual upgrade handshake on raw sockets. There is no built-in WebSocket server API.
Sources: http.md:4229-4236; http.md:706-808

## na-25
Answer: NOT DOCUMENTED. The docs give limits for header size (16 KiB), header count (2000) and requests per socket (0, meaning no limit), but no default maximum for request body size.
Sources: http.md:3757-3764; http.md:1818-1826; http.md:1876-1891