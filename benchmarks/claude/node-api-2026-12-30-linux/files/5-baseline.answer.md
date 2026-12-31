## na-01
Answer: By default, 10 listeners per single event. It is not a hard cap: more listeners can still be added, but Node prints a "possible EventEmitter memory leak" trace warning to stderr (`MaxListenersExceededWarning`). Change the limit per emitter with `emitter.setMaxListeners(n)` (`Infinity` or `0` means unlimited), or for all emitters with `events.defaultMaxListeners`. The per-emitter setting takes precedence.
Sources: events.md:1009-1024, events.md:1150-1201

## na-02
Answer: 511 (not 512). The actual queue length is determined by the OS through sysctl settings, such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If `delay` is larger than `2147483647` or less than `1`, it is set to `1` (ms). Non-integer delays are truncated to an integer.
Sources: timers.md:234-243

## na-04
Answer: 5 seconds (`server.keepAliveTimeout` defaults to `5000` ms), counted from when the last response has finished being written; the socket is then destroyed. A value of `0` disables the keep-alive timeout. Changing the value only affects new connections.
Sources: http.md:1913-1933, http.md:3548-3552

## na-05
Answer: 16 KiB (16384 bytes). Yes, it changed: v13.13.0 raised the default from 8 KiB to 16 KiB. (An earlier change, in v11.4.0/v10.15.0, had set the maximum to 8 KiB.) It is configurable with `--max-http-header-size`, or per server or client request with the `maxHeaderSize` option.
Sources: cli.md:1594-1606, http.md:3553-3556, http.md:3749-3764, errors.md:3287-3302

## na-06
Answer: `cost` (alias `N`; only one of the two may be specified) must be a power of two greater than one. The default is `16384`. It is also an error when approximately `128 * N * r > maxmem` (`maxmem` defaults to `32 * 1024 * 1024`), so larger costs may require raising `maxmem`.
Sources: crypto.md:5158-5167

## na-07
Answer: Exit code `9` (Invalid Argument). It is also used when an option requiring a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: `65536` bytes (64 KiB) for normal streams. Object mode does differ: the default is `16`, counted in objects rather than bytes. `highWaterMark` is a threshold, not a strict memory limit. The defaults can be changed with `stream.setDefaultHighWaterMark()`, and some APIs set their own default.
Sources: stream.md:349-354, stream.md:378-380, stream.md:3456-3481, stream.md:3598-3600, stream.md:3974-3976, fs.md:339

## na-09
Answer: By default it uses round-robin (`cluster.SCHED_RR`): the primary process listens, accepts connections and distributes them across the workers, with some built-in smarts to avoid overloading a worker. It is not the same on every OS: this is the default on all platforms except Windows. The alternative, `SCHED_NONE`, leaves distribution to the operating system, with workers accepting connections directly. The policy can be set with `cluster.schedulingPolicy` (before the first worker is spawned or `.setupPrimary()` is called) or `NODE_CLUSTER_SCHED_POLICY` (`'rr'` or `'none'`).
Sources: cluster.md:98-109, cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, so an error is thrown for unknown arguments, and also for arguments that do not match the configured `type`. Set `strict: false` to avoid this.
Sources: util.md:1509-1515

## na-11
Answer: `'ax'`: like `'a'` (open for appending) but fails if the path exists. `'ax+'` does the same for reading and appending.
Sources: fs.md:8286-8294

## na-12
Answer: `0o200` (`fs.constants.S_IWUSR`).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, which passes an array of certification authority authorization (CAA) records to the callback. The promise version is `dnsPromises.resolveCaa(hostname)`.
Sources: dns.md:592-615, dns.md:1293-1306

## na-14
Answer: Port 21. Setting the port to the protocol's default makes the `port` property an empty string (`''`).
Sources: url.md:383-393

## na-15
Answer: `'iso-8859-2'`. This is listed among the encodings supported by default with full ICU data; support varies by Node.js build configuration.
Sources: util.md:1979-1991

## na-16
Answer: It uses the pool when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, i.e. 4 KiB by default). The pool defaults to `8192` bytes, and `Buffer.poolSize` may be modified. The docs are inconsistent at the exact boundary: one passage says "less than" half, others say "less than or equal to" half.
Sources: buffer.md:826-838, buffer.md:867-869, buffer.md:1496-1505, buffer.md:5481

## na-17
Answer: `--max-old-space-size` wins: if that command-line argument is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1175-1182

## na-18
Answer: It introduces a race condition, because other processes may change the file's state between the check and the `fs.open()`, `fs.readFile()` or `fs.writeFile()` call. Instead, open/read/write the file directly and handle the error raised if it does not exist. `fs.exists()` is also deprecated, and its callback takes only a boolean rather than the usual `err` first parameter.
Sources: fs.md:2728, fs.md:2745-2758

## na-19
Answer: The test runner CLI defaults to `os.availableParallelism() - 1` files, adjustable with `--test-concurrency`. Yes, it changes: with `--experimental-test-isolation=none`, that flag is ignored and concurrency is one. The programmatic `run()` API differs: its `concurrency` option defaults to `false`, meaning one test file at a time.
Sources: cli.md:2274-2286, test.md:447-463, test.md:1273-1279

## na-20
Answer: No. `path.basename` treats the suffix as case-sensitive, even though Windows usually treats file names case-insensitively: `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED
The documents never mention GraphQL or MongoDB; the nearest topics are the generic HTTP client `http.request()` and the built-in `node:sqlite` module, which covers SQLite databases only.
Sources: http.md:3766-3768, sqlite.md:14

## na-22
Answer: NOT DOCUMENTED
The documents never mention Kubernetes or PostgreSQL; the only built-in database module they describe is `node:sqlite`, for SQLite databases.
Sources: sqlite.md:14

## na-23
Answer: NOT DOCUMENTED
The documents describe `server.maxConnections` as an integer threshold beyond which connections are closed (or, in cluster mode, routed to another worker by default), and say that since v21.0.0 `0` drops all incoming connections (previously it was interpreted as `Infinity`), but they state no default.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED
The documents describe only a browser-compatible `WebSocket` global and an HTTP `'upgrade'` event example that writes a raw `101` "Upgrade: WebSocket" response and echoes the socket's data, not a WebSocket server API or how to implement the protocol.
Sources: http.md:706-767, http.md:4229-4236, globals.md:1150-1168

## na-25
Answer: NOT DOCUMENTED
The `http.createServer` options include no body size limit; they document only a header size limit (`maxHeaderSize`, 16 KiB) and a time limit for receiving the entire request (`requestTimeout`, `300000` ms).
Sources: http.md:3517-3577