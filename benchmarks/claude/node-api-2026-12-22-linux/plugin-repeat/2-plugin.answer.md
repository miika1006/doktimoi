## na-01
Answer: By default you can register up to 10 listeners for any single event. It is not a hard cap: the emitter still accepts more listeners, but it prints a trace warning to stderr about a "possible EventEmitter memory leak". The warning's name is `MaxListenersExceededWarning`, and it carries `emitter`, `type` and `count` properties. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, which takes precedence over `events.defaultMaxListeners`. You can change it for all emitters with `events.defaultMaxListeners`, which also affects emitters created before the change. A value that is not a positive number throws a `RangeError`.
Sources: events.md:1150-1182, events.md:1197-1201

## na-02
Answer: 511 (not 512). The actual queue length is decided by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: `keepAliveTimeout` defaults to 5000 ms (5 seconds). This is how long the server waits for more incoming data after it has finished writing the last response, before it destroys the socket.
Sources: http.md:1913-1919, http.md:3545-3552

## na-05
Answer: The default is 16 KiB (16384 bytes). You can set it with the `--max-http-header-size` CLI option, or per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764, cli.md:1594-1606, http.md:3838-3841

## na-06
Answer: `cost` (N) must be a power of two greater than one. The default is 16384.
Sources: crypto.md:5242-5244, crypto.md:5155-5174

## na-07
Answer: Exit code `9` (Invalid Argument). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default is 65536 bytes (64 KiB), or 16 objects for `objectMode` streams. The default was raised in v22.0.0. You can read and change the defaults with `stream.getDefaultHighWaterMark(objectMode)` and `stream.setDefaultHighWaterMark(objectMode, value)`.
Sources: stream.md:3456-3468, stream.md:3478-3481, stream.md:3973-3992

## na-09
Answer: The default is round-robin (`SCHED_RR`). The primary process accepts new connections and distributes them across the workers in turn, with some built-in logic to avoid overloading a worker. It is not the same on every OS: Windows is the exception and uses `SCHED_NONE`, which leaves distribution to the operating system. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:98-109, cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1512, errors.md:2426-2429

## na-11
Answer: `'ax'`, which is like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive `x` flag (`O_EXCL`) may not work on network file systems.
Sources: fs.md:8283-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It resolves `CAA` records.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: 21.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'`. This is listed in the table of encodings supported by default with full ICU data.
Sources: util.md:1986-2011

## na-16
Answer: `Buffer.allocUnsafe()` uses the pre-allocated internal pool when `size` is less than `Buffer.poolSize >>> 1`, that is, the floor of half the pool size. In another passage the same page says "less than or equal to half" `Buffer.poolSize`. `Buffer.poolSize` defaults to 8192 bytes. By contrast, `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838, buffer.md:1496-1502

## na-17
Answer: `--max-old-space-size` wins: if it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`. V8 options like `--max-old-space-size` are also not supported in a Worker's `execArgv`.
Sources: worker_threads.md:1175-1185, worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because another process may change the file's state between the two calls. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated in favour of `fs.stat()` or `fs.access()`, and its callback takes only one boolean argument, unlike other Node.js callbacks.
Sources: fs.md:2728, fs.md:2744-2760

## na-19
Answer: By default it runs `os.availableParallelism() - 1` test files at a time (`--test-concurrency`). Yes, that changes without isolation: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1.
Sources: cli.md:2274-2286

## na-20
Answer: No. `basename` treats the suffix as case-sensitive even on Windows. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB anywhere.
Sources: none (index-wide search for graphql and mongodb found nothing)

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL anywhere.
Sources: none (index-wide search for kubernetes and postgresql found nothing)

## na-23
Answer: NOT DOCUMENTED. The documents give the type ({integer}) and what happens at the threshold: outside cluster mode the connection is closed; in cluster mode it is routed to another worker unless `dropMaxConnection` is true. Since v21.0.0, setting it to 0 drops all connections; before that, 0 meant Infinity. No default value is stated.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The documents only mention a browser-compatible `WebSocket` (a client, added in v22.5.0), plus a note that `server.closeAllConnections()` does not destroy sockets upgraded to WebSocket. They do not describe a built-in WebSocket server.
Sources: http.md:4229-4236, http.md:1708-1716

## na-25
Answer: NOT DOCUMENTED. The documents give no default request-body size limit for `http.createServer`. The closest text is a note under `http.ClientRequest` that the `Content-Length` header limits the response body size.
Sources: http.md:3517-3577, http.md:401-435