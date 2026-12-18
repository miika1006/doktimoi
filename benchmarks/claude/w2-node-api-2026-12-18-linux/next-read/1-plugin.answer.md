I've collected the evidence and am writing up the answers now.

## na-01
Answer: By default an `EventEmitter` prints a warning once more than 10 listeners are added for a single event. This is not a hard cap. Node still lets you add more listeners, but it writes a "possible EventEmitter memory leak" trace warning to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, where `Infinity` or `0` means unlimited. You can change it for every emitter with `events.defaultMaxListeners`, which throws a `RangeError` if the value is not a positive number. `setMaxListeners()` takes precedence over `defaultMaxListeners`. The `--trace-warnings` flag shows the stack trace for the warning.
Sources: events.md:1015-1024, events.md:1150-1195

## na-02
Answer: The default `backlog` is 511 (not 512). It is the maximum length of the queue of pending connections. The OS decides the actual length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If `delay` is larger than `2147483647` or less than `1`, it is set to `1`. Non-integer delays are truncated to an integer. The default delay is `1`.
Sources: timers.md:234-248

## na-04
Answer: `server.keepAliveTimeout` defaults to `5000` ms (5 seconds). That is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket. If new data arrives first, the regular inactivity timeout (`server.timeout`) is reset. A value of `0` disables the keep-alive timeout. Changing the value only affects new connections.
Sources: http.md:1913-1933, http.md:3548-3552, https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with the `--max-http-header-size` CLI option, and you can override it for individual servers and client requests with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default was raised from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606, http.md:3757-3764, http.md:3838-3841

## na-06
Answer: `cost` (alias `N`; you may set only one of them) must be a power of two greater than one. The default is `16384`.
Sources: crypto.md:5242-5247, crypto.md:5159-5160

## na-07
Answer: Exit code `9`, **Invalid Argument**. It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default `highWaterMark` is `65536` bytes (64 KiB). Object mode differs: its default is `16` (objects). The default was raised in v22.0.0. You can read the defaults with `stream.getDefaultHighWaterMark()` and change them with `stream.setDefaultHighWaterMark()`. One exception: for `http.OutgoingMessage`, if no socket is assigned, `writable.write()` starts returning false at `16384`.
Sources: stream.md:3952-3980, stream.md:3464-3481, http.md:3402-3405

## na-09
Answer: The default is round-robin. The primary process accepts connections and spreads them across the workers, with some built-in logic to avoid overloading any one worker. This is the default on all platforms except Windows. The other method is for the primary to send the listen socket to the workers so they accept connections directly. In practice that method can be very unbalanced.
Sources: cluster.md:98-115

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode `util.parseArgs()` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION` when an argument is not configured in `options`. It also throws when a value does not match the configured `type`. Set `strict: false` to stop this. `allowPositionals` defaults to `false` when strict and `true` otherwise.
Sources: util.md:1509-1515, errors.md:2426-2429

## na-11
Answer: `'ax'` works like `'a'` (append, creating the file if needed) but fails if the path exists. `'ax+'` is the same but also opens for reading. The `x` flag (`O_EXCL`) also fails on a symbolic link on POSIX, and it might not work on network file systems.
Sources: fs.md:8286-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2254-2260

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It resolves `CAA` records and returns an array of objects such as `{critical: 0, iodef: ...}` and `{critical: 128, issue: ...}`.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: Port 21. When the port is an empty string, it depends on the scheme, and "ftp" maps to 21.
Sources: url.md:388-399

## na-15
Answer: `'iso-8859-2'`. `'latin2'` is one of its aliases in the table of encodings supported with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: It uses the shared pool when `size` is less than or equal to half of `Buffer.poolSize`. `Buffer.poolSize` defaults to `8192` bytes, and you can change it. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:832-838, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. V8 options such as `--max-old-space-size` are not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1180-1182, worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because another process may change the file's state between the check and the `open`/`readFile`/`writeFile` call. Open, read or write the file directly and handle the error if it doesn't exist. `fs.exists` is also deprecated: use `fs.stat()` or `fs.access()` instead. Its callback is inconsistent with other Node callbacks because it takes a single boolean and no `err`.
Sources: fs.md:2728-2760

## na-19
Answer: The test runner CLI (`--test-concurrency`) runs `os.availableParallelism() - 1` test files at once by default. Yes, it changes: if `--experimental-test-isolation` is set to `'none'`, the flag is ignored and concurrency is one. The programmatic `run()` API is different. Its `concurrency` option defaults to `false`, which runs one file at a time; `true` runs `os.availableParallelism() - 1` files, and a number runs that many.
Sources: cli.md:2283-2286, test.md:1271-1280

## na-20
Answer: No. `basename` compares the suffix case-sensitively, even though Windows usually treats file names case-insensitively. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB at all.
Sources: none (an index search for graphql/mongodb found nothing)

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL at all.
Sources: none (an index search for kubernetes/postgresql found nothing)

## na-23
Answer: NOT DOCUMENTED. The docs describe `server.maxConnections` only as an integer and give no default. Outside cluster mode, connections over the threshold are closed. In cluster mode they are routed to another worker by default, or dropped if `server.dropMaxConnection` is `true`. Using it after a socket was sent to a child with `fork()` is not recommended.
Sources: net.md:612-631, net.md:307-317

## na-24
Answer: NOT DOCUMENTED. The docs describe no built-in WebSocket server. `http` exposes a browser-compatible `WebSocket` client (added in v22.5.0). The only server-side material is an example that handles the `'upgrade'` event on an `http.Server` and writes a raw "101 Web Socket Protocol Handshake" response.
Sources: http.md:4229-4236, http.md:716-767

## na-25
Answer: NOT DOCUMENTED. The docs give no default maximum request body size for `http.createServer`. They document related limits only: `maxHeaderSize` (16 KiB), `server.maxRequestsPerSocket` (default 0, no limit), and `Expect: 100-continue` handling.
Sources: http.md:3757-3764, http.md:1882-1891, http.md:1430-1443