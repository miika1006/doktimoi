## na-01
Answer: The default is 10 listeners per event. It is not a hard cap: Node still lets you add more listeners, but it prints a trace warning to stderr saying a "possible EventEmitter memory leak" was detected. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. Setting it to anything other than a positive number throws a `RangeError`. The `--trace-warnings` flag shows the stack trace for the warning.
Sources: events.md:1156-1172, events.md:1194-1195

## na-02
Answer: 511 (not 512). The `backlog` sets the maximum length of the queue of pending connections, but the operating system decides the actual length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default `delay` is 1.
Sources: timers.md:234-245

## na-04
Answer: 5000 ms (5 seconds), set by `server.keepAliveTimeout` or the `keepAliveTimeout` option of `http.createServer`. This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket. HTTPS servers have the same 5000 ms default.
Sources: http.md:1919, http.md:3548-3552, https.md:231

## na-05
Answer: 16 KiB (16384 bytes). You can change it with the `--max-http-header-size` CLI option, or per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3757-3764, http.md:3553-3556, cli.md:1594-1606

## na-06
Answer: `cost` must be a power of two greater than one. The default is 16384. (This is documented under `crypto.scryptSync`; `crypto.scrypt` takes the same `options` object.)
Sources: crypto.md:5242-5244, crypto.md:5155-5158

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default highWaterMark is 65536 bytes (64 KiB). Object mode is different: its default is 16 objects. You can change the defaults with `stream.setDefaultHighWaterMark(objectMode, value)`.
Sources: stream.md:3464-3468, stream.md:3478-3481

## na-09
Answer: By default it uses round-robin (`cluster.SCHED_RR`), but not on every OS. Windows is the exception: there the default leaves distribution to the operating system (`SCHED_NONE`), until libuv can distribute IOCP handles without a large performance hit. You can set the policy through `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is effectively frozen once the first worker is spawned or `.setupPrimary()` is called.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument that is not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. If you set `strict: false`, it does not throw.
Sources: util.md:1509-1512, errors.md:2426-2427

## na-11
Answer: `'ax'`, which works like `'a'` but fails if the path exists. `'ax+'` is the same for reading plus appending. The exclusive flag (`O_EXCL`) may not work on network file systems.
Sources: fs.md:8286-8295, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2255-2258, fs.md:7918-7921

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve `CAA` records, for example `[{critical: 0, iodef: 'mailto:pki@example.com'}, ...]`.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: 21.
Sources: url.md:381-399

## na-15
Answer: `'iso-8859-2'`. This is listed in the table of encodings supported by default with full ICU data; other build configurations may support different encodings.
Sources: util.md:1979-1991

## na-16
Answer: The pool is used only when `size` is less than `Buffer.poolSize >>> 1`, that is, half of `Buffer.poolSize` rounded down. The same pool also serves `Buffer.from(array)`, `Buffer.from(string)` and `Buffer.concat()`. A later passage on `Buffer.allocUnsafe(size).fill(fill)` says "less than or equal to half". The default `Buffer.poolSize` is 8192 bytes. `Buffer.alloc` never uses the pool.
Sources: buffer.md:826-838, buffer.md:1502

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Separately, V8 options like `--max-old-space-size` are not supported in a Worker's own `execArgv`.
Sources: worker_threads.md:1175-1182, worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because other processes can change the file's state between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated; the docs point to `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2728, fs.md:2754-2758

## na-19
Answer: By default it runs `os.availableParallelism() - 1` test files at once (set with `--test-concurrency`). Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1, with all test files running in the current process. The default isolation is `'process'`.
Sources: cli.md:2283-2286, test.md:1294-1297

## na-20
Answer: No. `basename` treats the suffix as case-sensitive even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:96-106

## na-21
Answer: NOT DOCUMENTED. Neither GraphQL nor MongoDB appears anywhere in the documentation.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Neither Kubernetes nor PostgreSQL appears anywhere in the documentation.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs give no default value. They do say that when the connection count reaches the threshold, Node closes the connection, or in cluster mode sends it to another worker unless `server.dropMaxConnection` is `true`. Since v21.0.0, setting it to `0` drops all incoming connections; before that, `0` meant `Infinity`.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The only WebSocket entry is a global `WebSocket` described as a "browser-compatible implementation" (added in v22.5.0), which gives no server API. The http docs only say that `server.closeAllConnections()` does not destroy sockets upgraded to WebSocket.
Sources: http.md:4229-4237, http.md:1708-1712

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` docs give no request body size limit. They do give related defaults: `maxHeaderSize` is 16384 bytes, `requestTimeout` is 300000 ms, and `server.maxRequestsPerSocket` is 0 (no limit).
Sources: http.md:3517-3580, http.md:1882-1891