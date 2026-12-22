## na-01
Answer: By default you can register up to 10 listeners for a single event. It is not a hard cap: the EventEmitter still accepts more listeners, but it prints a trace warning to stderr about a "possible EventEmitter memory leak". You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. The default must be a positive number, otherwise a `RangeError` is thrown. The `--trace-warnings` flag shows the stack trace for the warning.
Sources: events.md:1156-1172, events.md:1194-1195

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than 2147483647 or smaller than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-243

## na-04
Answer: By default the server waits 5000 ms (5 seconds) via `server.keepAliveTimeout`. This is the inactivity time after the last response is written before the socket is destroyed. A value of 0 turns the keep-alive timeout off. Changing the value only affects new connections.
Sources: http.md:1919-1933, https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with `--max-http-header-size`, or with the `maxHeaderSize` option per server or request. Yes, it changed: in v13.13.0 the default rose from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606, http.md:3757-3764, http.md:3553-3556

## na-06
Answer: The `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You may set only one of `cost` or `N`. It is also an error when roughly `128 * N * r > maxmem` (the default `maxmem` is 32 MiB).
Sources: crypto.md:5158-5167

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object-mode streams differ: their default is 16 objects. `stream.getDefaultHighWaterMark(objectMode)` returns these values.
Sources: stream.md:3464-3468, stream.md:3973-3976

## na-09
Answer: By default it uses round-robin: the primary process accepts connections and hands them out to workers in turn. It is not the same everywhere — round-robin is the default on all platforms except Windows. The other method has the primary create the listen socket and send it to workers, which accept connections directly. In practice that method tends to spread load very unevenly.
Sources: cluster.md:98-115

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode `util.parseArgs()` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION` for an argument not configured in `options`. With `strict: false` it does not throw for that.
Sources: util.md:1509-1512, errors.md:2426-2427

## na-11
Answer: `'ax'`: like `'a'` (append) but fails if the path exists. `'ax+'` does the same for read-and-append. The exclusive flag `x` (`O_EXCL`) may not work with network file systems.
Sources: fs.md:8283-8295, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2254-2258

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve CAA records.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: Port 21. Setting the port to the scheme's default makes `url.port` an empty string.
Sources: url.md:381-396

## na-15
Answer: `'iso-8859-2'`. This is listed under the encodings supported by default with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe(size)` uses the shared internal pool when `size` is less than or equal to half of `Buffer.poolSize`. `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc` never uses the pool.
Sources: buffer.md:832-838, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins: if that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options such as `--max-old-space-size` are not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1175-1182, worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because other processes may change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it doesn't exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback has a non-standard signature with only one boolean parameter.
Sources: fs.md:2728, fs.md:2745-2758

## na-19
Answer: By default it runs `os.availableParallelism() - 1` test files at a time. Yes, it changes: if `--experimental-test-isolation` is `'none'`, the `--test-concurrency` flag is ignored and concurrency is 1. In that mode all test files run in the current process; the default isolation is `'process'`.
Sources: cli.md:2283-2286, test.md:1294-1297

## na-20
Answer: No. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`, because the suffix is matched case-sensitively even on Windows.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. The documents don't mention GraphQL or MongoDB at all.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents don't mention Kubernetes or PostgreSQL.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs give no default for `server.maxConnections`. They only describe the behavior when it is reached: outside cluster mode the connection is closed; in cluster mode it is routed to another worker unless `server.dropMaxConnection` is true. Since v21.0.0, a value of 0 drops all incoming connections instead of meaning Infinity.
Sources: net.md:612-621

## na-24
Answer: NOT DOCUMENTED. The docs only describe a browser-compatible `WebSocket` client implementation (added in v22.5.0), not how to build a WebSocket server with built-in modules.
Sources: http.md:4229-4237

## na-25
Answer: NOT DOCUMENTED. The docs give no default request-body size limit for `http.createServer`. What they do document is header limits (`maxHeaderSize`, 16 KiB by default) and `requestTimeout` (300000 ms by default) for receiving the whole request.
Sources: http.md:3553-3563, http.md:3757-3764