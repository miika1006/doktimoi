## na-01
Answer: The default is 10 listeners for any single event. It is not a hard cap. Node still lets you add more listeners, but it prints a trace warning to stderr saying a "possible EventEmitter memory leak" was detected. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. Setting `defaultMaxListeners` to anything other than a positive number throws a `RangeError`. The `--trace-warnings` flag shows the stack trace for the warning.
Sources: events.md:1156-1161, events.md:1168-1172, events.md:1194-1195

## na-02
Answer: The `backlog` parameter defaults to 511 (not 512). The OS decides the actual queue length through sysctl settings, such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: 5000 ms (5 seconds). This is the `keepAliveTimeout` default: how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:1919, http.md:3548-3552, https.md:231

## na-05
Answer: The default is 16 KiB (16384 bytes), set by `--max-http-header-size` and overridable per server with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606, http.md:3553-3556

## na-06
Answer: The `cost` value must be a power of two greater than one. The default is 16384. (This is documented under `crypto.scryptSync`, which has the same options as `crypto.scrypt`.)
Sources: crypto.md:5242-5244, crypto.md:5155-5158

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default is 65536 bytes (64 KiB). Object mode differs: its default is 16 (objects). You can change these defaults with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3464-3468, stream.md:3478-3481

## na-09
Answer: By default it uses round-robin: the primary process listens on the port, accepts new connections and hands them to workers in turn, with some logic to avoid overloading a worker. This is the default on every platform except Windows. The other approach is for the primary to create the listen socket and send it to workers, which then accept connections directly. That approach should perform best in theory, but in practice distribution tends to be very unbalanced.
Sources: cluster.md:98-115

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and then an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1512, errors.md:2426-2429

## na-11
Answer: `'ax'` opens for appending like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending.
Sources: fs.md:8286-8295

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner). On Windows only the write permission can be changed, and owner, group and others are not distinguished.
Sources: fs.md:2254-2257, fs.md:2294-2296

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It resolves CAA records, returning objects such as `{critical: 0, iodef: ...}` or `{critical: 128, issue: ...}`.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: Port 21. If you set the port to the scheme's default, `port` becomes the empty string.
Sources: url.md:381-399

## na-15
Answer: `'iso-8859-2'`. `latin2` is one of its aliases in the table of encodings supported by default with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: The pool is used for `Buffer.allocUnsafe()` (and for `Buffer.from(array)`, `Buffer.from(string)` and `Buffer.concat()`) only when `size` is less than `Buffer.poolSize >>> 1`, that is, the floor of half of `Buffer.poolSize`. `Buffer.poolSize` defaults to 8192 bytes. `Buffer.alloc()` never uses the pool. Note that the same documentation also describes `allocUnsafe(size).fill()` as using the pool when the size is "less than or equal to" half of `poolSize`, so the two passages disagree on whether exactly half qualifies.
Sources: buffer.md:826-838, buffer.md:1502

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. (V8 options like `--max-old-space-size` are not supported in a Worker's `execArgv`.)
Sources: worker_threads.md:1180-1182, worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because other processes may change the file's state between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback takes only a boolean, unlike other Node callbacks.
Sources: fs.md:2728, fs.md:2745-2760

## na-19
Answer: By default, `os.availableParallelism() - 1` test files run concurrently (`--test-concurrency`). Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is one. The `isolation` option defaults to `'process'`, which runs each file in its own child process; `'none'` runs all files in the current process.
Sources: cli.md:2283-2286, test.md:1294-1297

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`, even though Windows usually treats file names case-insensitively.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. The documentation does not mention GraphQL or MongoDB anywhere.
Sources: none (index-wide search for "graphql" and "mongodb" found nothing)

## na-22
Answer: NOT DOCUMENTED. The documentation does not mention Kubernetes or PostgreSQL anywhere.
Sources: none (index-wide search for "kubernetes" and "postgresql" found nothing)

## na-23
Answer: NOT DOCUMENTED. The docs list `server.maxConnections` as an integer and give no default. When the threshold is reached, the connection is closed outside cluster mode; in cluster mode it is routed to another worker unless `dropMaxConnection` is `true`. Since v21.0.0, a value of 0 drops all incoming connections (before that, 0 meant Infinity).
Sources: net.md:612-621, net.md:629-631

## na-24
Answer: NOT DOCUMENTED. The built-in `WebSocket` (added v22.5.0) is only described as a browser-compatible implementation, i.e. a client. The closest the docs come is an `http` server `'upgrade'` event example that writes a raw "101 Web Socket Protocol Handshake" response and echoes the socket back; it is not a WebSocket server API.
Sources: http.md:4229-4236, http.md:725-767

## na-25
Answer: NOT DOCUMENTED. The docs give no default limit on request body size for `http.createServer`. They do document related limits: `maxHeaderSize` defaults to 16384 bytes, `server.maxHeadersCount` to 2000, and `maxRequestsPerSocket` to 0 (no limit).
Sources: http.md:3553-3556, http.md:1824-1826, http.md:1882-1891