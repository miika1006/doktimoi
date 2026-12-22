## na-01
Answer: By default an event can have at most 10 listeners. It is not a hard cap. Node still lets you add more, but it prints a trace warning to stderr that a "possible EventEmitter memory leak" was detected. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, which takes precedence. You can change it for all emitters with `events.defaultMaxListeners`, which also affects emitters created before the change. If that value is not a positive number, a `RangeError` is thrown.
Sources: events.md:1156-1172

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-243

## na-04
Answer: The default `keepAliveTimeout` is 5000 ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket. HTTPS servers also default to 5000.
Sources: http.md:1919, http.md:3548-3552, https.md:231

## na-05
Answer: The default limit is 16 KiB (16384 bytes). You can set it with `--max-http-header-size` or per server or request with the `maxHeaderSize` option. It did change: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606, http.md:3757-3764, http.md:3838-3841

## na-06
Answer: `cost` must be a power of two greater than one. The default is 16384. This applies to both `crypto.scrypt` and `crypto.scryptSync`.
Sources: crypto.md:5159-5160, crypto.md:5242-5244

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default highWaterMark is 65536 bytes (64 KiB). Object mode is different: its default is 16 (objects). You can read or change the defaults with `stream.getDefaultHighWaterMark` and `stream.setDefaultHighWaterMark`.
Sources: stream.md:3464-3468, stream.md:3478-3481

## na-09
Answer: The default is round-robin. The primary process accepts connections and spreads them across workers, with some built-in logic to avoid overloading a worker. It is not the same on every OS: round-robin is the default everywhere except Windows. The other approach is for the primary to create the listen socket and send it to workers, which then accept connections directly. In practice that approach tends to spread load unevenly.
Sources: cluster.md:98-115

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false`, no error is thrown.
Sources: util.md:1509-1512, errors.md:2426-2427

## na-11
Answer: `'ax'` opens for appending but fails if the path exists. `'ax+'` does the same for reading and appending.
Sources: fs.md:8286-8295

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2255-2264

## na-13
Answer: `dns.resolveCaa(hostname, callback)` returns them, and so does `dnsPromises.resolveCaa(hostname)`. Both resolve CAA records and return an array of objects, for example `{critical: 0, iodef: ...}`.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: Port 21.
Sources: url.md:381-398

## na-15
Answer: `'iso-8859-2'`. `latin2` is one of its aliases, listed under the encodings supported with full ICU data.
Sources: util.md:1988-1991

## na-16
Answer: The shared pool is used only when `size` is less than `Buffer.poolSize >>> 1`, which is the floor of half the pool size. A separate passage says "less than or equal to half" when comparing `allocUnsafe(size).fill()` with `alloc(size, fill)`. `Buffer.alloc()` never uses the pool. `Buffer.poolSize` defaults to 8192 bytes.
Sources: buffer.md:826-838, buffer.md:1496-1502

## na-17
Answer: `--max-old-space-size` wins. If it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`. You also cannot pass V8 options like `--max-old-space-size` through the Worker's `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1180-1182

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open, read or write. Open, read or write the file directly and handle the error if it doesn't exist. `fs.exists` is also deprecated; use `fs.stat()` or `fs.access()` instead. Its callback is also unusual: it gets only one boolean argument, with no `err` argument first.
Sources: fs.md:2728-2760

## na-19
Answer: For the CLI (`--test-concurrency`), the default is `os.availableParallelism() - 1` test files at once. It does change when isolation is off: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1. In the `run()` API, `concurrency` defaults to `false`, which means one file at a time; `true` means `os.availableParallelism() - 1`. With `isolation: 'none'`, all test files run in the current process.
Sources: cli.md:2274-2286, test.md:1271-1300

## na-20
Answer: No. `basename` compares the suffix case-sensitively, even on Windows. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-105

## na-21
Answer: NOT DOCUMENTED. A search of the documentation finds no mention of GraphQL or MongoDB.
Sources: none

## na-22
Answer: NOT DOCUMENTED. A search of the documentation finds no mention of Kubernetes or PostgreSQL.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs give `server.maxConnections` only as an integer and state no default. They say that when the limit is reached, the connection is closed (outside cluster mode) or routed to another worker (in cluster mode, unless `dropMaxConnection` is set). Since v21.0.0, a value of 0 drops all incoming connections; it used to mean Infinity.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The docs describe only a browser-compatible `WebSocket` client (added in v22.5.0). There is also an `http` `'upgrade'` example that writes a 101 handshake by hand and echoes the socket, but no built-in WebSocket server API.
Sources: http.md:4229-4236, http.md:725-767

## na-25
Answer: NOT DOCUMENTED. The docs state no default maximum request body size. The related limits they give are a 16 KiB header-size limit (`maxHeaderSize`) and `Content-Length` checks via `strictContentLength`.
Sources: http.md:3757-3764, http.md:401-435