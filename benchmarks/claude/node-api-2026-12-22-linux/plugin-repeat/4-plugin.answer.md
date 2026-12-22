## na-01
Answer: By default an `EventEmitter` prints a warning once more than 10 listeners are added for a single event. This is not a hard cap. The emitter still accepts more listeners and writes a "possible EventEmitter memory leak" trace warning to stderr. You can change the limit per instance with `emitter.setMaxListeners(n)`, where `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, which affects existing emitters too and throws a `RangeError` if the value is not a positive number. `setMaxListeners` takes precedence over `defaultMaxListeners`.
Sources: events.md:1150-1173, events.md:1009-1024

## na-02
Answer: 511 (not 512). The `backlog` parameter sets the maximum length of the pending-connection queue. The actual length is decided by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:402-426

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1 ms.
Sources: timers.md:222-248

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket. A value of 0 disables the keep-alive timeout. Changing the value only affects new connections.
Sources: http.md:1913-1933, https.md:225-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with the `--max-http-header-size` CLI option, or override it per server or client request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764, http.md:3553-3556, cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You can give only one of `cost` and `N`. It is an error when roughly `128 * N * r > maxmem`, where `maxmem` defaults to 32 * 1024 * 1024.
Sources: crypto.md:5155-5168

## na-07
Answer: Exit code 9 (Invalid Argument). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default is 65536 bytes (64 KiB). Object mode differs: the default there is 16 objects.
Sources: stream.md:3456-3468, stream.md:3973-3976

## na-09
Answer: The default policy is round-robin (`cluster.SCHED_RR`) on every OS except Windows. On Windows the documents say it will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently, so the default there is leaving it to the OS (`SCHED_NONE`). You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is effectively frozen once the first worker is spawned or `.setupPrimary()` is called.
Sources: cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Setting `strict: false` turns this error off.
Sources: util.md:1509-1512, errors.md:2418-2429

## na-11
Answer: `'ax'`, which is like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive `x` flag (`O_EXCL`) might not work with network file systems.
Sources: fs.md:8281-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2254-2258

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve `CAA` records, for example `[{critical: 0, iodef: 'mailto:pki@example.com'}, {critical: 128, issue: 'pki.example.com'}]`.
Sources: dns.md:592-615, dns.md:1293-1307

## na-14
Answer: Port 21. If you set the port to the protocol's default, `port` becomes an empty string.
Sources: url.md:370-401

## na-15
Answer: `'iso-8859-2'`. This is listed in the table of encodings supported by default with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe(size)` uses the internal pool when `size` is less than or equal to half of `Buffer.poolSize`. `Buffer.poolSize` defaults to 8192 bytes and can be modified. `Buffer.alloc` never uses the pool.
Sources: buffer.md:832-838, buffer.md:1496-1505

## na-17
Answer: `--max-old-space-size` wins. If it is set on the command line, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options such as `--max-old-space-size` are not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1175-1184, worker_threads.md:1149-1153

## na-18
Answer: Checking first creates a race condition, because another process can change the file between the two calls. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` itself is deprecated; the documents point to `fs.stat()` or `fs.access()`.
Sources: fs.md:2711-2782

## na-19
Answer: By default the runner runs `os.availableParallelism() - 1` test files at once (set with `--test-concurrency`). If isolation is `'none'`, that flag is ignored and concurrency is 1, and all test files run in the current process. The default isolation is `'process'`.
Sources: cli.md:2274-2286, test.md:1294-1297

## na-20
Answer: No. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`, because the suffix is compared case-sensitively even on Windows.
Sources: path.md:69-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB anywhere.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL anywhere.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The documents give the type (integer) and say what happens at the threshold: outside cluster mode the connection is closed, and in cluster mode it is routed to another worker unless `dropMaxConnection` is true. They also say that since v21.0.0 a value of 0 drops all connections, where it used to mean Infinity. No default value is stated.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The documents only describe a global `WebSocket` (added in v22.5.0), a browser-compatible implementation with no server API.
Sources: http.md:4229-4236

## na-25
Answer: NOT DOCUMENTED. The documents give no default request body size limit for `http.createServer`. The related limits they do document are `maxHeaderSize` (16 KiB), `maxHeadersCount` (2000) and `maxRequestsPerSocket` (default 0, meaning no limit).
Sources: http.md:3478-3559, http.md:1070-1074, http.md:1876-1891