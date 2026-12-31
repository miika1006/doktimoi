## na-01
Answer: 10 listeners per single event by default. It is not a hard cap: more listeners can still be added, but Node prints a "possible EventEmitter memory leak" trace warning to stderr (`MaxListenersExceededWarning`). Change the limit for one emitter with `emitter.setMaxListeners(n)` (`Infinity` or `0` means unlimited), or for all emitters with `events.defaultMaxListeners`. The per-emitter setting takes precedence.
Sources: events.md:1156-1201, events.md:1018-1022

## na-02
Answer: 511 (not 512). The actual queue length is determined by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If `delay` is larger than `2147483647` or less than `1`, it is set to `1` (ms). Non-integer delays are truncated to an integer.
Sources: timers.md:235-243

## na-04
Answer: 5000 ms (5 seconds) of inactivity after it finishes writing the last response, after which the socket is destroyed (`server.keepAliveTimeout`). A value of `0` disables the keep-alive timeout. Changes affect only new connections.
Sources: http.md:1913-1933, http.md:3548-3552

## na-05
Answer: 16 KiB (16384 bytes). Yes, it changed: v13.13.0 raised the default from 8 KiB to 16 KiB. It is configurable with `--max-http-header-size`, or per server or client request with the `maxHeaderSize` option.
Sources: cli.md:1594-1606, http.md:3553-3556, http.md:3749-3764

## na-06
Answer: `cost` (alias `N`; only one of the two may be specified) must be a power of two greater than one. The default is `16384`. It is also bounded by memory: it is an error when approximately `128 * N * r > maxmem`, where `maxmem` defaults to `32 * 1024 * 1024`.
Sources: crypto.md:5159-5167

## na-07
Answer: Exit code `9` (Invalid Argument). It is also used when an option that requires a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: `65536` bytes (64 KiB) for normal streams. Object mode does differ: the default is `16` objects. The value is a threshold, not a strict memory limit, and the defaults can be changed with `stream.setDefaultHighWaterMark()`. Some APIs set their own default, e.g. `fs.createWriteStream()` uses `16384`.
Sources: stream.md:349-354, stream.md:378-380, stream.md:3467-3481, stream.md:3598-3600, stream.md:3974-3976, fs.md:2676

## na-09
Answer: Round-robin (`cluster.SCHED_RR`): the primary process listens, accepts connections and distributes them across the workers, with some logic to avoid overloading one. It is not the same on every OS: this is the default everywhere except Windows. The alternative, `cluster.SCHED_NONE`, leaves scheduling to the operating system. The policy can be set through `cluster.schedulingPolicy` (before the first worker is spawned or `.setupPrimary()` is called) or `NODE_CLUSTER_SCHED_POLICY` (`'rr'` or `'none'`).
Sources: cluster.md:98-115, cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, so an error is thrown for unknown arguments, and also for arguments that do not match the configured `type`. Set `strict: false` to avoid this.
Sources: util.md:1509-1512

## na-11
Answer: `'ax'`, which is like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending.
Sources: fs.md:8286-8294

## na-12
Answer: `0o200` (`fs.constants.S_IWUSR`).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, which resolves `CAA` records. The promise version is `dnsPromises.resolveCaa(hostname)`.
Sources: dns.md:592-613, dns.md:437, dns.md:1293-1301

## na-14
Answer: Port 21. It applies when the `port` value is the empty string; setting `port` to the protocol's default port also makes it the empty string.
Sources: url.md:383-393

## na-15
Answer: `'iso-8859-2'`. This is listed among the encodings supported by default with full ICU data; other build configurations support different sets of encodings.
Sources: util.md:1979-1991

## na-16
Answer: When `size` is less than `Buffer.poolSize >>> 1` (half the pool size, 4 KiB by default). The pool is `8192` bytes by default, and `Buffer.poolSize` can be modified. The docs are inconsistent at the exact boundary: two passages say "less than" half, another says "less than or equal to" half.
Sources: buffer.md:826-838, buffer.md:867-869, buffer.md:1496-1505

## na-17
Answer: `--max-old-space-size` wins: if that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1180-1182

## na-18
Answer: It introduces a race condition, because other processes may change the file's state between the check and the `fs.open()`, `fs.readFile()` or `fs.writeFile()` call. Instead, open, read or write the file directly and handle the error raised. In addition, `fs.exists()` is deprecated, and its callback is non-standard (a single boolean, no `err` parameter).
Sources: fs.md:2728, fs.md:2745-2758

## na-19
Answer: The test runner CLI defaults to `os.availableParallelism() - 1` files, configurable with `--test-concurrency`. Yes, it changes: with `--experimental-test-isolation=none`, that flag is ignored and concurrency is one. For the programmatic `run()` API, `concurrency` instead defaults to `false`, meaning one file at a time.
Sources: cli.md:2283-2286, cli.md:1137-1141, test.md:449-463, test.md:1273-1279

## na-20
Answer: No. `path.basename` treats the suffix as case-sensitive, even on Windows: `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED
The docs never mention GraphQL or MongoDB; the only database module they describe is `node:sqlite`, for SQLite, alongside generic HTTP request APIs.
Sources: sqlite.md:9-40, http.md:3766 (all files searched for "graphql" and "mongo")

## na-22
Answer: NOT DOCUMENTED
The docs never mention Kubernetes or PostgreSQL; the only database module they describe is `node:sqlite`, for SQLite.
Sources: sqlite.md:9-40 (all files searched for "kubernetes", "k8s" and "postgres")

## na-23
Answer: NOT DOCUMENTED
The docs describe `server.maxConnections` only as an integer, what happens when the threshold is reached, and that since v21.0.0 a value of `0` drops all incoming connections (previously it was interpreted as `Infinity`), without stating a default.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED
The docs describe no built-in WebSocket server, only a browser-compatible `WebSocket` implementation and an HTTP `'upgrade'` event whose example writes a bare 101 response and echoes the raw socket, without covering the full WebSocket handshake or framing.
Sources: globals.md:1150-1168, http.md:4229-4236, http.md:706-767, http.md:1648-1662

## na-25
Answer: NOT DOCUMENTED
The docs give no request body size limit for `http.createServer`; they document only related limits, such as header size (16 KiB), header count (2000) and the time to receive the entire request (300000 ms).
Sources: http.md:3517-3577, http.md:1818-1849