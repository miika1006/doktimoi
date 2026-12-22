## na-01
Answer: By default an EventEmitter allows 10 listeners per event before it warns. This is not a hard limit. Node still adds more listeners, but it prints a "possible EventEmitter memory leak" warning to stderr, named `MaxListenersExceededWarning`. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. `setMaxListeners` takes precedence, and a value that is not a positive number throws a `RangeError`.
Sources: events.md:1156-1201

## na-02
Answer: The `backlog` defaults to 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:402-426

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default `delay` is 1.
Sources: timers.md:234-248

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds). This is how long the server waits for more data after it finishes writing the last response before it destroys the socket. A value of 0 turns the keep-alive timeout off. Changing it only affects new connections. `https.Server` has the same default.
Sources: http.md:1913-1933; https.md:225-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can set it with `--max-http-header-size` or with a per-server or per-request `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764; http.md:3553-3556; cli.md:1594-1606

## na-06
Answer: `cost` (N) must be a power of two greater than one. The default is 16384.
Sources: crypto.md:5130-5174; crypto.md:5223-5244

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects. `stream.getDefaultHighWaterMark(objectMode)` returns the current default.
Sources: stream.md:3456-3468; stream.md:3973-3981

## na-09
Answer: The default is round-robin (`cluster.SCHED_RR`) on every OS except Windows, where distribution is left to the operating system. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` (`SCHED_RR` or `SCHED_NONE`) or with the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Strict mode also throws when an argument does not match its configured `type`. With `strict: false` it does not throw.
Sources: util.md:1494-1512; errors.md:2418-2429

## na-11
Answer: `'ax'`: like `'a'` (append) but fails if the path exists. `'ax+'` is the read-and-append version. The exclusive flag is `O_EXCL`. On POSIX it also fails for a symlink, even one pointing to a missing path, and it may not work on network file systems.
Sources: fs.md:8283-8297; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2248-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve CAA (certification authority authorization) records.
Sources: dns.md:592-615; dns.md:1293-1307

## na-14
Answer: 21.
Sources: url.md:370-405

## na-15
Answer: `'iso-8859-2'`. `latin2` is one of its aliases in the list of encodings supported with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe(size)` uses the internal pool when `size` is less than or equal to half of `Buffer.poolSize`. `Buffer.alloc` never uses the pool. `Buffer.poolSize` defaults to 8192 bytes and can be modified.
Sources: buffer.md:832-838; buffer.md:1496-1505

## na-17
Answer: `--max-old-space-size` wins. If it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`. Separately, V8 options like `--max-old-space-size` are not supported in a Worker's `execArgv`.
Sources: worker_threads.md:1148-1152; worker_threads.md:1175-1182

## na-18
Answer: It creates a race condition, because other processes can change the file between the check and the open. Open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated; the docs point to `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2711-2782

## na-19
Answer: By default the runner uses `os.availableParallelism() - 1` concurrent test files. Yes, it changes: if isolation is `'none'`, the concurrency flag is ignored and concurrency is 1, because all files run in the current process. Isolation defaults to `'process'`.
Sources: cli.md:2274-2286; test.md:1294-1297

## na-20
Answer: No. `basename` compares the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:69-109

## na-21
Answer: NOT DOCUMENTED. Neither GraphQL nor MongoDB appears anywhere in the documentation.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Neither Kubernetes nor PostgreSQL appears anywhere in the documentation.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs describe `server.maxConnections` as an integer threshold but give no default. When it is reached, the connection is closed, or in cluster mode routed to another worker unless `dropMaxConnection` is set. Since v21.0.0, a value of 0 drops all connections (it used to mean Infinity).
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The docs only list a browser-compatible `WebSocket` (client) global, added in v22.5.0. There is also an example that handles the HTTP `'upgrade'` event and writes a 101 handshake on the raw socket, but no built-in WebSocket server API is documented.
Sources: http.md:4229-4236; http.md:706-808

## na-25
Answer: NOT DOCUMENTED. No default request-body size limit is described for `http.createServer`. The docs only document header limits (`maxHeaderSize`, default 16 KiB) and `Content-Length` handling.
Sources: http.md:3478-3559; http.md:401-435