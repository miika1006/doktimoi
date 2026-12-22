## na-01
Answer: By default an `EventEmitter` allows 10 listeners for any single event. It is not a hard cap. Node still lets you add more listeners, but it prints a "possible EventEmitter memory leak" trace warning (`MaxListenersExceededWarning`) to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, which takes precedence over the global default. You can change it for all emitters, including ones already created, with `events.defaultMaxListeners`. Setting it to anything other than a positive number throws a `RangeError`.
Sources: events.md:1150-1189; process.md:628-638; process.md:685-687

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than `2147483647` or less than `1`, Node sets it to `1`. Non-integer delays are truncated to an integer. The default delay is `1`.
Sources: timers.md:234-248

## na-04
Answer: 5000 ms (5 seconds), set by `server.keepAliveTimeout` or the `keepAliveTimeout` option of `createServer`. This is how long the server waits for more incoming data after it finishes writing the last response before destroying the socket. HTTPS servers use the same 5000 ms default.
Sources: http.md:1919; http.md:3548-3552; https.md:231

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with the `--max-http-header-size` CLI option or override it with the `maxHeaderSize` option for servers and client requests. Yes, it changed: in v13.13.0 the default rose from 8 KiB to 16 KiB.
Sources: http.md:3749-3764; cli.md:1606 (section metadata); http.md:3838-3841

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is `16384`. Only one of `cost` and `N` may be given. It is also an error when approximately `128 * N * r > maxmem` (default `maxmem` is 32 MiB).
Sources: crypto.md:5155-5167; crypto.md:5242-5244

## na-07
Answer: Exit code `9`, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default `highWaterMark` is 65536 (64 KiB). Object mode differs: its default is 16 (objects). You can read these defaults with `stream.getDefaultHighWaterMark(objectMode)` and change them with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3464-3468; stream.md:3478-3481

## na-09
Answer: By default the primary process accepts connections and hands them to workers round-robin (`SCHED_RR`). It is not the same everywhere: Windows is the exception and leaves distribution to the OS (`SCHED_NONE`). The documents say Windows will switch to round-robin once libuv can distribute IOCP handles without a large performance hit. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`).
Sources: cluster.md:98-109; cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1512; errors.md:2426-2429

## na-11
Answer: `'ax'`. It is like `'a'` (append) but fails if the path exists. `'ax+'` does the same for read-and-append. The exclusive flag may not work on network file systems.
Sources: fs.md:8283-8297; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve `CAA` records.
Sources: dns.md:606-615; dns.md:1301-1307

## na-14
Answer: Port 21. If you set the port to the scheme's default, `url.port` becomes `''`.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'`. This alias is listed under the encodings supported with full ICU data.
Sources: util.md:1986-1993

## na-16
Answer: Node pre-allocates an internal pool of size `Buffer.poolSize`, which defaults to 8192 bytes. `Buffer.allocUnsafe()` (and `Buffer.from(array)`, `Buffer.from(string)` and `Buffer.concat()`) uses the pool only when `size` is less than `Buffer.poolSize >>> 1`, that is, half the pool size. A nearby passage says "less than or equal to half". `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838; buffer.md:1502

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. V8 options like `--max-old-space-size` are also not supported in the Worker's own `execArgv`.
Sources: worker_threads.md:1175-1185; worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because another process may change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated, and its callback is unusual: it takes only one boolean argument instead of an `err` first. The documents recommend `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2728-2760

## na-19
Answer: The test runner CLI runs `os.availableParallelism() - 1` test files at once by default, set with `--test-concurrency`. Yes, it changes without isolation: with `--experimental-test-isolation=none` the flag is ignored and concurrency is one. All files are then imported into the runner process, and top-level tests run with a concurrency of one. In the programmatic `run()` API, `concurrency` defaults to `false`, meaning one file at a time.
Sources: cli.md:2283-2286; test.md:449-467; test.md:1272-1297

## na-20
Answer: No. `basename` treats the suffix as case-sensitive. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`, even though Windows treats the names as the same file.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. Neither GraphQL nor MongoDB appears anywhere in the indexed documentation.
Sources: none (index-wide search found no matches)

## na-22
Answer: NOT DOCUMENTED. Neither Kubernetes nor PostgreSQL appears anywhere in the indexed documentation.
Sources: none (index-wide search found no matches)

## na-23
Answer: NOT DOCUMENTED. The documents describe what happens when the `maxConnections` threshold is reached: outside cluster mode the connection is closed, and in cluster mode it is routed to another worker unless `dropMaxConnection` is set. Since v21.0.0, setting it to `0` drops all connections; before that, `0` was interpreted as `Infinity`. No default value is given.
Sources: net.md:612-621; net.md:629-631

## na-24
Answer: NOT DOCUMENTED. The documents only mention a browser-compatible `WebSocket` client global (added in v22.5.0), and note that `server.closeAllConnections()` does not destroy sockets upgraded to WebSocket. They describe no built-in WebSocket server.
Sources: http.md:4229-4236; http.md:1708-1712

## na-25
Answer: NOT DOCUMENTED. The documents give header limits (`maxHeaderSize` 16 KiB, `maxHeadersCount` 2000) and timeouts, but no default limit on request body size.
Sources: http.md:3517-3571; http.md:1824-1826; http.md:3757-3764