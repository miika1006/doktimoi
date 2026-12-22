## na-01
Answer: By default you can register up to 10 listeners for a single event. It is not a hard cap. The emitter still accepts more listeners, but it prints a "possible EventEmitter memory leak" warning to stderr (`MaxListenersExceededWarning`). You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. `setMaxListeners` takes precedence over `defaultMaxListeners`. If `defaultMaxListeners` is set to a value that is not a positive number, a `RangeError` is thrown.
Sources: events.md:1150-1189, process.md:628-638, process.md:685-687

## na-02
Answer: The default backlog is 511 (not 512). The actual queue length is decided by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: The default `keepAliveTimeout` is 5000 ms. This is how long the server waits for more incoming data after it has finished writing the last response, before it destroys the socket.
Sources: http.md:3545-3552

## na-05
Answer: The default is 16 KiB (16384 bytes). You can set it with `--max-http-header-size` or the per-server `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default rose from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606, http.md:3553-3556

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You can give `cost` or `N`, but not both. There is also a memory check: it is an error when about `128 * N * r > maxmem`, where `maxmem` defaults to 32 * 1024 * 1024.
Sources: crypto.md:5158-5167

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 (objects). You can change the defaults with `stream.setDefaultHighWaterMark(objectMode, value)`.
Sources: stream.md:3464-3468, stream.md:3478-3481

## na-09
Answer: By default the cluster module uses round-robin: the primary process accepts connections and spreads them across workers, with some logic to avoid overloading one worker. This is the default on every platform except Windows. The other method lets the primary create the listen socket and send it to workers, which then accept connections themselves. In practice that method tends to spread load very unevenly.
Sources: cluster.md:98-115

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode `util.parseArgs()` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION` when an argument is not configured in `options`. It also throws when a value does not match the configured `type`. With `strict: false` it does not throw.
Sources: util.md:1509-1512, errors.md:2426-2429

## na-11
Answer: `'ax'` works like `'a'` (append, creating the file if needed) but fails if the path exists. `'ax+'` does the same for read-and-append. The exclusive `x` flag (`O_EXCL`) may not work on network file systems.
Sources: fs.md:8283-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner). On Windows only the write permission can be changed, and Windows does not distinguish between owner, group and others.
Sources: fs.md:2254-2257, fs.md:2294-2296

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve CAA records, e.g. `[{critical: 0, iodef: 'mailto:pki@example.com'}, {critical: 128, issue: 'pki.example.com'}]`.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: Port 21. If you set `url.port` to a scheme's default port, `port` becomes the empty string.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'`. `latin2` is one of its aliases in the table of encodings supported by default, with full ICU data. Builds with small-icu or without ICU support only UTF-8/UTF-16 encodings.
Sources: util.md:1986-1991, util.md:2023-2036

## na-16
Answer: `Buffer.allocUnsafe()` takes memory from the shared pool only for small sizes. One passage says sizes less than or equal to half of `Buffer.poolSize`; another says less than `Buffer.poolSize >>> 1`. `Buffer.alloc()` and `Buffer.allocUnsafeSlow()` never use the pool. `Buffer.poolSize` defaults to 8192 bytes and can be changed.
Sources: buffer.md:826-838, buffer.md:5479-5483, buffer.md:1496-1505

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options like `--max-old-space-size` are not supported in the Worker's own `execArgv` option.
Sources: worker_threads.md:1180-1182, worker_threads.md:1148-1152

## na-18
Answer: Checking first creates a race condition, because another process can change the file between the `fs.exists()` call and `fs.open()`, `readFile()` or `writeFile()`. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists()` is also deprecated; the docs point to `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2728, fs.md:2754-2782

## na-19
Answer: By default the runner executes `os.availableParallelism() - 1` test files at once (`--test-concurrency`). Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1. Isolation defaults to `'process'`, which runs each file in its own child process.
Sources: cli.md:2274-2286, test.md:1294-1297

## na-20
Answer: No. The suffix is matched case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`. This holds even though Windows treats file names as case-insensitive.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. Neither GraphQL nor MongoDB is mentioned anywhere in the documents.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Neither Kubernetes nor PostgreSQL is mentioned anywhere in the documents.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The documents say what happens when the `maxConnections` threshold is reached: outside cluster mode the connection is closed; in cluster mode it is sent to another worker unless `dropMaxConnection` is `true`. Since v21.0.0 a value of 0 drops all connections (before, 0 meant Infinity). No default value is stated.
Sources: net.md:601-621, net.md:623-631

## na-24
Answer: NOT DOCUMENTED. The documents only describe a browser-compatible `WebSocket` client (added in v22.5.0) and an example of handling an HTTP `'upgrade'` event on a raw socket. There is no built-in WebSocket server API.
Sources: http.md:4229-4236, http.md:706-808, http.md:1708-1716

## na-25
Answer: NOT DOCUMENTED. The documents give limits for headers (`maxHeaderSize` 16 KiB, `maxHeadersCount` 2000) and requests per socket (`maxRequestsPerSocket` 0, meaning no limit), but no default request body size limit.
Sources: http.md:3553-3556, http.md:1818-1826, http.md:1876-1891, http.md:1424-1443