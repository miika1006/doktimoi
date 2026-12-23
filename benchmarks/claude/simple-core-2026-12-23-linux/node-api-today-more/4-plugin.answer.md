## na-01
Answer: By default you can register up to 10 listeners for a single event. It is not a hard cap. Node still adds more listeners, but it prints a trace warning to stderr about a "possible EventEmitter memory leak". The warning is a `MaxListenersExceededWarning` with `emitter`, `type` and `count` properties. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, which takes precedence. You can change it for all emitters with `events.defaultMaxListeners`, which also affects emitters created earlier. A value that is not a positive number throws a `RangeError`.
Sources: events.md:1150-1182, events.md:1197-1201

## na-02
Answer: The default backlog is 511 (not 512). The OS sets the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:402-423

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: The default `keepAliveTimeout` is 5000 ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:1913-1919, http.md:3548-3552, https.md:225-231

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with `--max-http-header-size` or the per-server or per-request `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3757-3764, http.md:3553-3556, cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You may specify only one of `cost` and `N`. It is an error when roughly `128 * N * r > maxmem`, where `maxmem` defaults to 32 MiB.
Sources: crypto.md:5155-5167, crypto.md:5242-5244

## na-07
Answer: Exit code 9 (Invalid Argument). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects. You can read and change these defaults with `stream.getDefaultHighWaterMark()` and `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3456-3481

## na-09
Answer: By default it uses round-robin (`SCHED_RR`): the primary process accepts connections and spreads them across the workers. This is not the same on every OS. Windows is the exception and leaves distribution to the operating system (`SCHED_NONE`). Windows will switch to round-robin once libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`).
Sources: cluster.md:98-109, cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an undeclared argument throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. If you set `strict: false`, it does not throw.
Sources: util.md:1509-1512, errors.md:2418-2429

## na-11
Answer: `'ax'` opens for appending like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag `x` may not work on network file systems.
Sources: fs.md:8281-8297, fs.md:8337-8340

## na-12
Answer: NOT DOCUMENTED. The fs constants table names `S_IWUSR` ("writable by owner") but gives no octal value.
Sources: fs.md:7900-7921

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It returns CAA records.
Sources: dns.md:592-615, dns.md:1293-1307

## na-14
Answer: Port 21.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'`. This is listed under the encodings supported with full ICU data.
Sources: util.md:1986-1993

## na-16
Answer: `Buffer.allocUnsafe()` uses the pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). One passage says "less than or equal to half". The pool size defaults to 8192 bytes. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838, buffer.md:1496-1502

## na-17
Answer: `--max-old-space-size` wins. If it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`. Separately, V8 options such as `--max-old-space-size` are not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1175-1187

## na-18
Answer: It creates a race condition, because other processes can change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated in favour of `fs.stat()` or `fs.access()`.
Sources: fs.md:2711-2728, fs.md:2754-2782

## na-19
Answer: The default is `os.availableParallelism() - 1` files at a time (set with `--test-concurrency`). Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1. With isolation `'none'`, all test files run in the current process. The default isolation is `'process'`.
Sources: cli.md:2274-2286, test.md:1294-1297

## na-20
Answer: No. `basename` compares the suffix case-sensitively, even on Windows. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:69-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB at all.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL at all.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs say that at the threshold Node closes the connection, or in cluster mode routes it to another worker unless `dropMaxConnection` is true. Since v21.0.0, a value of 0 drops all connections; before that, 0 meant Infinity. No default value is given.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The docs only describe a browser-compatible `WebSocket` (added in v22.5.0) and note that `closeAllConnections()` does not destroy sockets upgraded to WebSocket. They give no way to create a WebSocket server.
Sources: http.md:4229-4236, http.md:1708-1712

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` options cover header size (`maxHeaderSize`, default 16 KiB) and timeouts, but give no default request body size limit.
Sources: http.md:3517-3556, http.md:401-435