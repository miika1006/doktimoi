I've finished searching the docs; here are the answers. Five of the 25 are not covered by the docs (na-21 to na-25).

## na-01
Answer: By default, a single event can have up to `10` listeners. It is not a hard limit. The emitter still adds more listeners, but prints a "possible EventEmitter memory leak" trace warning to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`, which must be a positive number or a `RangeError` is thrown. `setMaxListeners(n)` takes precedence over `defaultMaxListeners`. Changing `defaultMaxListeners` affects every emitter, including ones created before the change. `--trace-warnings` shows the warning's stack trace.
Sources: events.md:1150-1182, events.md:1194-1195

## na-02
Answer: The default backlog is 511 (not 512). The OS sets the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:409-423

## na-03
Answer: If the delay is larger than `2147483647` or less than `1`, it is set to `1`. Non-integer delays are cut down to an integer. The default delay is `1`.
Sources: timers.md:234-248

## na-04
Answer: The default `server.keepAliveTimeout` is `5000` ms (5 seconds) of inactivity after the last response is written; then the socket is destroyed. New data resets the regular `server.timeout`. A value of `0` turns the keep-alive timeout off. A change only applies to new connections. You can also set it with the `keepAliveTimeout` option of `http.createServer` (default `5000`).
Sources: http.md:1913-1933, http.md:3548-3552, https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). Yes, it changed: in v13.13.0 the default rose from 8 KiB to 16 KiB. You can change it with `--max-http-header-size`, or per server or request with the `maxHeaderSize` option (supported since v13.3.0).
Sources: cli.md:1594-1606, http.md:3749-3764, http.md:3553-3556, http.md:3478-3515

## na-06
Answer: `cost` (alias `N`; specify only one of the two) must be a power of two greater than one. The default is `16384`. Other defaults are `blockSize` `8` and `parallelization` `1`. This text comes from the `scryptSync` options list; the docs describe `scrypt` as the asynchronous version of the same function.
Sources: crypto.md:5242-5247, crypto.md:5172-5174

## na-07
Answer: Exit code `9`, **Invalid Argument**. It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default is `65536` bytes (64 KiB) for both Readable and Writable streams. Object mode differs: the default there is `16` objects. The default was raised in v22.0.0. `stream.getDefaultHighWaterMark` and `stream.setDefaultHighWaterMark` read and change it. One exception: `http.OutgoingMessage.writableHighWaterMark` uses the underlying socket's value if one is assigned, and otherwise `16384`.
Sources: stream.md:3572-3600, stream.md:3952-3976, stream.md:3456-3481, http.md:3402-3405

## na-09
Answer: By default it uses round-robin: the primary process accepts connections and hands them to workers in turn, with some logic to avoid overloading a worker. This is not the same on every OS. Windows does not use `SCHED_RR` by default; the other policy, `SCHED_NONE`, leaves distribution to the operating system. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is frozen once the first worker spawns or `setupPrimary()` is called.
Sources: cluster.md:98-105, cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false`, no error is thrown.
Sources: util.md:1509-1515, errors.md:2426-2429

## na-11
Answer: `'ax'`, which works like `'a'` but fails if the path exists. `'ax+'` does the same with reading and appending. On POSIX, the exclusive flag (`O_EXCL`) also fails on a symlink, even one pointing to a path that doesn't exist. It may not work on network file systems.
Sources: fs.md:8289-8294, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner). On Windows only the write permission can be changed, and owner, group and others are not told apart.
Sources: fs.md:2254-2257, fs.md:2292-2296

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` for promises. Each returns `CAA` records as an array of objects, for example `{critical: 0, iodef: ...}` or `{critical: 128, issue: ...}`.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: Port 21. If you set the port to the scheme's default, `url.port` becomes `''`.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'`. Its other aliases are `csisolatin2`, `iso-ir-101`, `iso8859-2`, `iso88592`, `iso_8859-2`, `iso_8859-2:1987` and `l2`. This table is in the section on encodings supported with full ICU data.
Sources: util.md:1988-1991, util.md:2064-2065

## na-16
Answer: `Buffer.allocUnsafe(size)` uses the pool only when `size` is less than `Buffer.poolSize >>> 1`, that is, half the pool size rounded down. `Buffer.poolSize` defaults to `8192` bytes and can be changed. `Buffer.from(array)`, `Buffer.from(string)` and `Buffer.concat()` use the same pool. `Buffer.alloc()` never does. One inconsistency: the `Buffer.alloc` comparison says `allocUnsafe(size).fill()` uses the pool when `size` is "less than or equal to" half the pool size.
Sources: buffer.md:826-838, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins: if it is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. In the same way, `--max-semi-space-size` overrides `maxYoungGenerationSizeMb`.
Sources: worker_threads.md:1175-1185

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the `open`/`readFile`/`writeFile` call. Instead, open, read or write the file directly and handle the error if it doesn't exist. `fs.exists` is also deprecated; the docs point to `fs.stat()` or `fs.access()`.
Sources: fs.md:2728, fs.md:2754-2782

## na-19
Answer: For the CLI, `--test-concurrency` defaults to `os.availableParallelism() - 1`. Yes, isolation changes it: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is one. For the `run()` API, `concurrency` defaults to `false`, meaning one file at a time; `true` means `os.availableParallelism() - 1`. With `isolation: 'none'`, all files run in the current process (the default is `'process'`).
Sources: cli.md:2283-2286, test.md:1271-1300

## na-20
Answer: No. `basename` matches the suffix case-sensitively even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The words GraphQL and MongoDB do not appear anywhere in the documentation.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The words Kubernetes and PostgreSQL do not appear anywhere in the documentation.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs give no default for `server.maxConnections`. They say that at the threshold, connections are closed outside cluster mode, or routed to another worker in cluster mode unless `dropMaxConnection` is `true`. Since v21.0.0, `0` drops all connections; before that, `0` meant Infinity.
Sources: net.md:601-631, net.md:307-317

## na-24
Answer: NOT DOCUMENTED. The docs only list a browser-compatible `WebSocket` implementation (added in v22.5.0) and describe no built-in server API. They also note that `closeAllConnections()` does not destroy sockets upgraded to WebSocket.
Sources: http.md:4229-4236, http.md:1708-1711

## na-25
Answer: NOT DOCUMENTED. The docs give no default request-body size limit; they document header limits (`maxHeaderSize`, 16 KiB) and say the `Content-Length` header can be used to limit body size.
Sources: http.md:3517-3559, http.md:401-435, http.md:3749-3764