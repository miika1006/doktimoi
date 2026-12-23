## na-01
Answer: The default is 10 listeners per event. Adding more makes Node print a "possible EventEmitter memory leak" trace warning (MaxListenersExceededWarning) to stderr. It is not a hard cap: the extra listeners are still added. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, which takes precedence, or for all emitters with `events.defaultMaxListeners`. That second setting also affects emitters created before the change. Setting it to anything other than a positive number throws a RangeError.
Sources: events.md:1150-1189; process.md:628-638, 685-687

## na-02
Answer: 511 (not 512). The OS determines the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: `keepAliveTimeout` defaults to 5000 ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:1919, 3548-3552; https.md:231

## na-05
Answer: The default is 16 KiB (16384 bytes). It can be changed with the `--max-http-header-size` CLI option or overridden per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3757-3764, 3838-3841; cli.md:1606

## na-06
Answer: `cost` must be a power of two greater than one. The default is 16384.
Sources: crypto.md:5242-5244, 5155-5158

## na-07
Answer: Exit code 9 (Invalid Argument). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default highWaterMark is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects. You can change the defaults with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3464-3468, 3478-3481

## na-09
Answer: By default it uses round-robin (`SCHED_RR`) on all operating systems except Windows, where distribution is left to the OS (`SCHED_NONE`). Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is effectively frozen once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1512; errors.md:2426-2427

## na-11
Answer: `'ax'` works like `'a'` (append) but fails if the path exists. `'ax+'` is the read-and-append version. The exclusive flag might not work on network file systems.
Sources: fs.md:8283-8297, 8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200`.
Sources: fs.md:2254-2264

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve CAA records.
Sources: dns.md:606-615, 1301-1307

## na-14
Answer: 21.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'`. This is in the table of encodings supported by default with full ICU data; builds with ICU disabled support only utf-8 and utf-16le.
Sources: util.md:1986-1991, 2035-2038

## na-16
Answer: `Buffer.poolSize` defaults to 8192 bytes. The pool is used when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). The same paragraph covers `Buffer.from(array)`, `Buffer.from(string)` and `Buffer.concat()`. The documents conflict slightly at exactly half: another paragraph says `allocUnsafe(size).fill()` uses the pool if `size` is less than *or equal to* half the pool size. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838, 1502

## na-17
Answer: The `--max-old-space-size` command-line argument wins: if it is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Separately, V8 options like `--max-old-space-size` are not supported in a Worker's `execArgv`.
Sources: worker_threads.md:1180-1182, 1148-1152

## na-18
Answer: It creates a race condition, because other processes may change the file between the check and the open, read or write. The documents say to open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback is inconsistent: it takes a single boolean and no `err` argument.
Sources: fs.md:2728-2760

## na-19
Answer: By default, up to `os.availableParallelism() - 1` test files run concurrently. If isolation is set to `'none'`, the concurrency setting is ignored and only one runs at a time. In that mode all test files run in the current process; the default isolation is `'process'`, which uses one child process per file.
Sources: cli.md:2283-2286; test.md:1294-1297

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documentation never mentions GraphQL or MongoDB.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documentation never mentions Kubernetes or PostgreSQL.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The documents describe `server.maxConnections` as an integer threshold but give no default. They do say what happens when it is reached: outside cluster mode the connection is closed; in cluster mode it is routed to another worker unless `dropMaxConnection` is true. Since v21.0.0, setting it to `0` drops all connections; before that, `0` meant Infinity.
Sources: net.md:612-621, 629-631

## na-24
Answer: NOT DOCUMENTED. The documents mention only a browser-compatible `WebSocket` implementation (added in v22.5.0) and an HTTP `'upgrade'` event example that writes a handshake response by hand and echoes the socket; neither is presented as a WebSocket server API.
Sources: http.md:4236; http.md:727-767

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` options list no request body size limit; it documents only header limits (`maxHeaderSize` of 16 KiB, `maxHeadersCount` of 2000) and timeouts.
Sources: http.md:3517-3577, 3757-3764, 1824-1826