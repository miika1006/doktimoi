## na-01
Answer: The default limit is 10 listeners for a single event. It is not a hard cap. Node still lets you add more listeners, but it prints a trace warning to stderr about a "possible EventEmitter memory leak". The warning is a `MaxListenersExceededWarning` and carries the `emitter`, `type` and `count` properties. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for every emitter with `events.defaultMaxListeners`. The global setting also affects emitters created earlier, but a per-emitter `setMaxListeners` takes precedence over it. If the value is not a positive number, a `RangeError` is thrown.
Sources: events.md:1156-1201

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:404-447

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: The default `keepAliveTimeout` is 5000 ms (5 seconds) of inactivity after the server has finished writing the last response. After that the socket is destroyed. A value of 0 disables the keep-alive timeout. Changing the value only affects new connections. The HTTPS server uses the same default.
Sources: http.md:1919-1933; http.md:3548-3552; https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). It changed in v13.13.0, when the default was raised from 8 KiB to 16 KiB. You can change it with the `--max-http-header-size` command-line option. Servers and client requests can override it with the `maxHeaderSize` option (on a server this limits the size of incoming request headers). `http.maxHeaderSize` is a read-only property.
Sources: cli.md:1594-1606; http.md:3757-3764; http.md:3553-3556

## na-06
Answer: The `cost` value (alias `N`) must be a power of two greater than one. The default is 16384. `cost` and `N` cannot both be given. There is also a memory bound: it is an error when roughly `128 * N * r > maxmem`, and `maxmem` defaults to 32 MiB.
Sources: crypto.md:5242-5256 (the options are listed under `crypto.scryptSync`; the `crypto.scrypt` entry at crypto.md:5155-5174 takes the same `options` object)

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4325-4363

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode streams differ: their default is 16 objects. The documents give these defaults for Readable streams, Writable streams and `stream.getDefaultHighWaterMark()`.
Sources: stream.md:3464-3468; stream.md:3597-3600; stream.md:3973-3976

## na-09
Answer: By default the cluster module uses round-robin (`SCHED_RR`): the primary process accepts connections and spreads them across the workers. This is the default on every OS except Windows. Windows leaves distribution to the operating system for now and will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:94-136; cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw. Strict mode also makes `allowPositionals` default to `false`.
Sources: util.md:1506-1518; errors.md:2426-2429

## na-11
Answer: The `'ax'` flag: it works like `'a'` but fails if the path already exists. `'ax+'` does the same for reading and appending. The exclusive `x` flag (`O_EXCL`) may not work on network file systems.
Sources: fs.md:8286-8309; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2260

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve CAA records, which are equivalent to `resolve()` with rrtype `'CAA'`.
Sources: dns.md:611-615; dns.md:1301-1307; dns.md:437

## na-14
Answer: Port 21. Setting the port to the scheme's default makes `port` the empty string.
Sources: url.md:381-398

## na-15
Answer: `'latin2'` is an alias of `'iso-8859-2'`. This is listed under the encodings supported with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe()` (and `Buffer.from(array)`, `Buffer.from(string)` and `Buffer.concat()`) uses the pool only when `size` is less than `Buffer.poolSize >>> 1`, which is half the pool size rounded down. The `Buffer.allocUnsafe()` section phrases this as "less than or equal to half" of `Buffer.poolSize`. `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838; buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins: if it is set on the command line, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`. Also, V8 options such as `--max-old-space-size` are not supported in a Worker's `execArgv`.
Sources: worker_threads.md:1175-1189; worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because another process can change the file between the two calls. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback has an unusual signature with no `err` parameter.
Sources: fs.md:2728-2784

## na-19
Answer: The test runner CLI runs `os.availableParallelism() - 1` test files at once by default (`--test-concurrency`). If isolation is `'none'`, the flag is ignored and concurrency is 1. The programmatic `run()` API has a different default: `concurrency: false`, which means one file at a time, while `true` means `os.availableParallelism() - 1`.
Sources: cli.md:2283-2286; test.md:1271-1297

## na-20
Answer: No. `basename` compares the suffix case-sensitively, even on Windows: `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents never mention GraphQL or MongoDB; the only built-in database module they describe is `node:sqlite` (`DatabaseSync`).
Sources: sqlite.md:115-169

## na-22
Answer: NOT DOCUMENTED. The documents never mention Kubernetes or PostgreSQL; the only built-in database they cover is SQLite, and deployment comes up only incidentally, as in the Corepack offline workflow.
Sources: sqlite.md:115-169; corepack.md:92-100

## na-23
Answer: NOT DOCUMENTED. The documents only say that `server.maxConnections` is an integer: once it is reached, new connections are closed (or routed to another worker in cluster mode unless `dropMaxConnection` is `true`) and a `'drop'` event is emitted, but no default is given.
Sources: net.md:612-631; net.md:307-317

## na-24
Answer: NOT DOCUMENTED. The documents only describe a browser-compatible `WebSocket` client global, which `--no-experimental-websocket` disables, and show an HTTP `'upgrade'` event example that writes the handshake by hand, but they never describe a built-in WebSocket server API.
Sources: globals.md:1165-1168; http.md:4236; http.md:769-808

## na-25
Answer: NOT DOCUMENTED. The documents list no default request body size limit for `http.createServer`; the related limits they give are `maxHeaderSize` (16 KiB), `requestTimeout` (300000 ms), `headersTimeout` (60000 ms) and `maxRequestsPerSocket` (0, no limit).
Sources: http.md:3517-3577; http.md:1882-1891