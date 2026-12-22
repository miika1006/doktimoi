## na-01
Answer: By default, up to 10 listeners can be registered for a single event. This is not a hard cap. More listeners can still be added, but Node prints a trace warning to stderr saying a "possible EventEmitter memory leak" was detected. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. That value must be a positive number, otherwise a `RangeError` is thrown.
Sources: events.md:1156-1161, events.md:1168-1172

## na-02
Answer: 511 (not 512). The actual queue length is decided by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If `delay` is larger than `2147483647` or less than `1`, it is set to `1`. Non-integer delays are truncated to an integer. The default delay is `1`.
Sources: timers.md:234-248

## na-04
Answer: `server.keepAliveTimeout` defaults to `5000` ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket. A value of `0` disables the keep-alive timeout. A change only affects new connections. `https.Server` also defaults to 5000.
Sources: http.md:1919-1933, https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). It can be configured with `--max-http-header-size` or with the per-server or per-request `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3757-3764, http.md:3553-3559, cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is `16384`.
Sources: crypto.md:5155-5160, crypto.md:5242-5244

## na-07
Answer: Exit code `9` (Invalid Argument): either an unknown option was specified, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default highWaterMark is `65536` (64 KiB). In `objectMode` it is `16` (objects). You can change the defaults with `stream.setDefaultHighWaterMark(objectMode, value)`.
Sources: stream.md:3464-3468, stream.md:3478-3481

## na-09
Answer: The default is round-robin (`cluster.SCHED_RR`) on all operating systems except Windows, where the default leaves distribution to the OS (`SCHED_NONE`). Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). It is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, so `util.parseArgs()` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION` for an argument that is not configured in `options`. With `strict: false` it does not throw.
Sources: util.md:1509-1512, errors.md:2426-2429

## na-11
Answer: `'ax'`: like `'a'` (append), but it fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag `'x'` (`O_EXCL`) might not work on network file systems.
Sources: fs.md:8286-8295, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2254-2264

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve `CAA` records, for example `[{critical: 0, iodef: ...}, {critical: 128, issue: ...}]`.
Sources: dns.md:611-615, dns.md:1301-1307

## na-14
Answer: Port 21.
Sources: url.md:388-398

## na-15
Answer: `'iso-8859-2'` (`'latin2'` is one of its aliases).
Sources: util.md:1988-1993

## na-16
Answer: `Buffer.allocUnsafe(size)` uses the pre-allocated internal pool when `size` is no more than half of `Buffer.poolSize`. One passage says "less than or equal to half", another says "less than `Buffer.poolSize >>> 1`". The pool size defaults to `8192` bytes and can be changed. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838, buffer.md:1502-1505

## na-17
Answer: The `--max-old-space-size` command-line argument wins: if it is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Separately, V8 options such as `--max-old-space-size` are not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1175-1185

## na-18
Answer: It creates a race condition, because other processes may change the file's state between the two calls. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated; use `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2728, fs.md:2754-2782

## na-19
Answer: By default, `os.availableParallelism() - 1` test files run at once (`--test-concurrency`). Yes, it changes: if `--experimental-test-isolation` is `'none'`, that flag is ignored and concurrency is one, with all test files running in the current process.
Sources: cli.md:2283-2286, test.md:1294-1297

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB at all.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL at all.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The documents give only its type (integer) and behavior: when the threshold is reached, connections are closed, or in cluster mode routed to another worker unless `dropMaxConnection` is `true`. Since v21.0.0, `0` drops all incoming connections (previously it meant Infinity).
Sources: net.md:612-621, net.md:629-631

## na-24
Answer: NOT DOCUMENTED. The documents only say that Node provides a browser-compatible `WebSocket` implementation (added v22.5.0), and that `server.closeAllConnections()` does not destroy sockets upgraded to WebSocket. They describe no built-in WebSocket server.
Sources: http.md:4236, http.md:1708-1716

## na-25
Answer: NOT DOCUMENTED. The documents give no default request body size limit for `http.createServer`; its documented size default is `maxHeaderSize` (16384 bytes) for headers.
Sources: http.md:3517-3559, http.md:401-435