Note: the reference documentation has no default for net.Server `maxConnections`, no default HTTP request body size limit and no built-in WebSocket server. It also has nothing on GraphQL, MongoDB, PostgreSQL or Kubernetes. I marked those questions NOT DOCUMENTED and gave what the documents do say.

## na-01
Answer: By default, an EventEmitter prints a warning when more than 10 listeners are added for one event. It is not a hard cap. More listeners are still added, but Node writes a "possible EventEmitter memory leak" trace warning to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`; `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, which must be a positive number or a RangeError is thrown. `setMaxListeners` takes precedence over `defaultMaxListeners`.
Sources: events.md:1015-1024, events.md:1150-1189

## na-02
Answer: The default backlog is 511 (not 512). The actual queue length is decided by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:409-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: 5000 ms (5 seconds), set by `server.keepAliveTimeout` or the `keepAliveTimeout` option of `createServer`. If new data arrives before then, the regular inactivity timeout (`server.timeout`) is reset. A value of 0 turns the keep-alive timeout off. Changing the value only affects new connections.
Sources: http.md:1913-1933, http.md:3548-3552, https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). It is set by `--max-http-header-size` and readable as `http.maxHeaderSize`, and it can be overridden per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606, http.md:3757-3764, http.md:3552-3555, http.md:3838-3841

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. Only one of `cost` and `N` may be given. The text I read is under `scryptSync`, which lists the options and defaults.
Sources: crypto.md:5242-5247, crypto.md:5172-5174

## na-07
Answer: Exit code 9 (Invalid Argument). It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: 65536 bytes (64 KiB). Object mode is different: the default there is 16 (objects). `stream.getDefaultHighWaterMark(objectMode)` returns these values.
Sources: stream.md:3464-3468, stream.md:3973-3976

## na-09
Answer: By default it uses round-robin (`cluster.SCHED_RR`) on every OS except Windows, which leaves distribution to the operating system. Windows will switch to round-robin once libuv can distribute IOCP handles without a large performance cost. You can set the policy with `cluster.schedulingPolicy` (`SCHED_RR` or `SCHED_NONE`) or with the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument that is not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Strict mode also throws when a value does not match the configured `type`. With `strict: false` it does not throw.
Sources: util.md:1509-1515, errors.md:2426-2427

## na-11
Answer: `'ax'` works like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag `x` (O_EXCL) may not work on network file systems.
Sources: fs.md:8286-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)`. It resolves CAA records, for example `[{critical: 0, iodef: 'mailto:...'}, {critical: 128, issue: 'pki.example.com'}]`.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: Port 21. If you set the port to the scheme's default, `port` becomes the empty string `''`.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'` (this table is for builds with full ICU data).
Sources: util.md:1988-1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the pool only when `size` is less than `Buffer.poolSize >>> 1`, that is, half the pool size rounded down. Another passage in the same document says "less than or equal to half". The default `Buffer.poolSize` is 8192 bytes, and it can be changed. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options such as `--max-old-space-size` are not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1180-1182, worker_threads.md:1148-1152

## na-18
Answer: Checking first creates a race condition, because other processes can change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated: use `fs.stat()` or `fs.access()`. Its callback has a single boolean argument instead of the usual `err` first.
Sources: fs.md:2728, fs.md:2744-2758

## na-19
Answer: For the CLI, `--test-concurrency` defaults to `os.availableParallelism() - 1` test files at once. If `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1. For the `run()` API, `concurrency` defaults to `false`, which runs one file at a time; `true` runs `os.availableParallelism() - 1` files.
Sources: cli.md:2283-2286, test.md:1272-1279

## na-20
Answer: No. `basename` compares the extension case-sensitively, even on Windows. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. A search for GraphQL and MongoDB found no matching sources in the documents.
Sources: none

## na-22
Answer: NOT DOCUMENTED. A search for Kubernetes and PostgreSQL found no matching sources in the documents.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The documents only describe what happens at the limit. Outside cluster mode, the connection is closed. In cluster mode, it is routed to another worker by default, or closed if `server.dropMaxConnection` is true. A `'drop'` event is emitted. No default value is given.
Sources: net.md:612-621, net.md:629-631, net.md:307-317

## na-24
Answer: NOT DOCUMENTED. The documents only mention a browser-compatible `WebSocket` implementation, added in v22.5.0, which is a client. They also note that `closeAllConnections()` does not destroy sockets upgraded to protocols like WebSocket.
Sources: http.md:4229-4236, http.md:1708-1711

## na-25
Answer: NOT DOCUMENTED. The `createServer` options list header and timeout limits but no body size limit. The limits are `maxHeaderSize` 16384, `headersTimeout` 60000 ms and `requestTimeout` 300000 ms.
Sources: http.md:3517-3577