## na-01
Answer: By default, a single event can have up to 10 listeners. It is not a hard cap. Node still lets you add more listeners, but it prints a trace warning to stderr saying a "possible EventEmitter memory leak" was detected. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. If `defaultMaxListeners` is set to something that is not a positive number, a `RangeError` is thrown. The `--trace-warnings` flag shows the stack trace for the warning.
Sources: events.md:1156-1172, events.md:1194-1195

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: By default it waits 5000 ms (the `keepAliveTimeout` option). This is how long the server waits for more incoming data after it has finished writing the last response, before it destroys the socket.
Sources: http.md:3548-3552

## na-05
Answer: The default is 16 KiB (16384 bytes). It can be set with the `--max-http-header-size` CLI option, or overridden per server or client request with the `maxHeaderSize` option. It did change: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3757-3765, cli.md:1606 (section metadata), http.md:3838-3841

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one, and the default is 16384. You can specify only one of `cost` and `N`. It is an error when roughly `128 * N * r > maxmem`, where `maxmem` defaults to 32 * 1024 * 1024.
Sources: crypto.md:5160-5167

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode does differ: its default is 16 objects. You can change the defaults with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3464-3468, stream.md:3478-3481

## na-09
Answer: By default the cluster module uses round-robin. The primary process accepts new connections and hands them out to the workers in turn, with some built-in logic to avoid overloading a worker. It is not the same on every OS: Windows is the exception and does not use round-robin by default. In the second approach, the primary creates the listen socket and sends it to the workers, which accept connections directly. In practice that second approach often spreads connections very unevenly.
Sources: cluster.md:98-115

## na-10
Answer: Yes, by default. `strict` defaults to `true`, so it throws `ERR_PARSE_ARGS_UNKNOWN_OPTION` when an argument is not configured in `options`. It also throws when an argument doesn't match the `type` configured for it. Set `strict: false` to avoid these errors.
Sources: util.md:1509-1512, errors.md:2426-2427

## na-11
Answer: `'ax'`: like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag may not work on network file systems.
Sources: fs.md:8283-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2254-2264

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It returns an array of objects such as `{critical: 0, iodef: ...}` and `{critical: 128, issue: ...}`.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: Port 21. If you set the port to the scheme's default, `url.port` becomes the empty string.
Sources: url.md:381-399

## na-15
Answer: `'iso-8859-2'`. This is listed under encodings supported by default with full ICU data, and the supported set depends on how Node.js was built.
Sources: util.md:1979-1991

## na-16
Answer: `Buffer.allocUnsafe(size)` may use the shared pool when `size` is less than or equal to half of `Buffer.poolSize`. Another passage says "less than `Buffer.poolSize >>> 1`". The default `Buffer.poolSize` is 8192 bytes, and the value can be changed. `Buffer.alloc()` and `Buffer.allocUnsafeSlow()` never use the pool.
Sources: buffer.md:826-838, buffer.md:5479-5483, buffer.md:1502-1505

## na-17
Answer: The command-line `--max-old-space-size` wins. It overrides `resourceLimits.maxOldGenerationSizeMb`. V8 options such as `--max-old-space-size` are not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1180-1182, worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it doesn't exist. `fs.exists()` is also deprecated; the docs say to use `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2728, fs.md:2754-2758

## na-19
Answer: For the CLI, `--test-concurrency` defaults to `os.availableParallelism() - 1`. If isolation is set to `'none'`, the flag is ignored and concurrency is 1. For the `run()` API, `concurrency` defaults to `false`, meaning one file at a time. With `true` it runs `os.availableParallelism() - 1` files in parallel. With `isolation: 'none'`, all test files run in the current process.
Sources: cli.md:2283-2286, test.md:1274-1280, test.md:1294-1297

## na-20
Answer: No. `basename` compares the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:96-106

## na-21
Answer: NOT DOCUMENTED. The documentation never mentions GraphQL or MongoDB.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documentation never mentions Kubernetes or PostgreSQL.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs describe what happens at the threshold: outside cluster mode the connection is closed, and in cluster mode it is routed to another worker unless `dropMaxConnection` is `true`. They also note that since v21.0.0 a value of `0` drops all connections (it used to mean Infinity), but they don't give a default value.
Sources: net.md:612-621, net.md:629-631

## na-24
Answer: NOT DOCUMENTED. The HTTP docs list a browser-compatible `WebSocket` (added in v22.5.0) and show an `'upgrade'` event example that writes a raw handshake and echoes the socket, but they don't explain how to build a WebSocket server.
Sources: http.md:4236, http.md:769-808

## na-25
Answer: NOT DOCUMENTED. The docs give header limits (`maxHeaderSize`, 16 KiB by default) and `maxRequestsPerSocket` (0, meaning no limit), but no default request body size limit.
Sources: http.md:3757-3765, http.md:1882-1891, http.md:3517-3552