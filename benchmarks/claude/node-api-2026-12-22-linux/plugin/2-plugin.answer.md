## na-01
Answer: By default, an event can have up to 10 listeners. This is not a hard cap. Node still lets you add more listeners, but it prints a "possible EventEmitter memory leak" trace warning to stderr. The warning is a `MaxListenersExceededWarning` with `emitter`, `type` and `count` properties. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. The latter also affects emitters created before the change. `setMaxListeners(n)` takes precedence over `events.defaultMaxListeners`. If the value is not a positive number, a `RangeError` is thrown.
Sources: events.md:1150-1182, events.md:1197-1201

## na-02
Answer: The default backlog is 511 (not 512). The OS sets the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: The default is 5000 ms (5 seconds), set by `server.keepAliveTimeout` or the `keepAliveTimeout` option of `createServer`. A value of 0 disables the keep-alive timeout. Changing the value only affects new connections, not existing ones.
Sources: http.md:1919-1933, http.md:3548-3552

## na-05
Answer: The default is 16384 bytes (16 KiB), set with `--max-http-header-size`. Servers and client requests can override it with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606, http.md:3757-3764, http.md:3553-3556

## na-06
Answer: `cost` (N) must be a power of two greater than one. The default is 16384. This applies to both `crypto.scrypt` and `crypto.scryptSync`.
Sources: crypto.md:5159-5160, crypto.md:5242-5244

## na-07
Answer: Exit code `9` (Invalid Argument). It means an unknown option was specified, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB), or 16 (objects) in `objectMode`. You can change the defaults with `stream.setDefaultHighWaterMark(objectMode, value)`.
Sources: stream.md:3464-3481

## na-09
Answer: The default is round-robin (`cluster.SCHED_RR`) on all operating systems except Windows. On Windows the default is to leave distribution to the operating system (`SCHED_NONE`). Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. You can set the policy through `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is frozen once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
Sources: cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Strict mode also throws when an argument does not match its configured `type`. With `strict: false`, no error is thrown.
Sources: util.md:1509-1512, errors.md:2418-2427

## na-11
Answer: The `'ax'` flag, which is like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag `x` (`O_EXCL`) may not work on network file systems.
Sources: fs.md:8286-8300, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` has the octal value `0o200` (write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)` returns them, and so does `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve CAA records.
Sources: dns.md:592-615, dns.md:1293-1307

## na-14
Answer: Port 21.
Sources: url.md:381-401

## na-15
Answer: `'latin2'` is an alias of `'iso-8859-2'`. This is listed under the encodings supported with full ICU data.
Sources: util.md:1986-1993

## na-16
Answer: `Buffer.allocUnsafe(size)` uses the pool only when `size` is less than `Buffer.poolSize >>> 1`, which is half the pool size rounded down. The pool size defaults to 8192 bytes. The documents describe the cutoff in two ways: "less than" in one place and "less than or equal to half" in the `allocUnsafe(size).fill()` comparison. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838, buffer.md:1496-1502

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Also note that a Worker's `execArgv` does not support V8 options such as `--max-old-space-size`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1175-1185

## na-18
Answer: It creates a race condition, because another process can change the file between the two calls. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists()` is also deprecated in favor of `fs.stat()` or `fs.access()`.
Sources: fs.md:2711-2728, fs.md:2754-2758

## na-19
Answer: By default, the test runner runs `os.availableParallelism() - 1` test files at once (`--test-concurrency`). Yes, it changes: if `--experimental-test-isolation` is set to `'none'`, the flag is ignored and concurrency is one, with all files running in the current process.
Sources: cli.md:2274-2286, test.md:1294-1297

## na-20
Answer: No. `basename` treats the suffix as case-sensitive even on Windows. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:69-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB.
Sources: none (searching the index for both terms found nothing)

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL.
Sources: none (searching the index for both terms found nothing)

## na-23
Answer: NOT DOCUMENTED. The documents give the type only as `{integer}` with no default. They say that since v21.0.0 a value of 0 drops all incoming connections, where 0 used to mean Infinity. When the limit is reached, the connection is closed, or in cluster mode it is routed to another worker unless `dropMaxConnection` is `true`.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The documents only describe a browser-compatible `WebSocket` client (added in v22.5.0) and an `'upgrade'` event example that writes a raw 101 handshake on a socket. They do not cover a built-in WebSocket server.
Sources: http.md:4229-4236, http.md:706-808, http.md:1708-1716

## na-25
Answer: NOT DOCUMENTED. The documents give no default limit on request body size. The related server limits they list are `maxHeaderSize` 16384, `maxHeadersCount` 2000, `requestTimeout` 300000 ms and `maxRequestsPerSocket` 0 (no limit).
Sources: http.md:3517-3577, http.md:1818-1826, http.md:1876-1891