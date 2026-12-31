I've finished looking through the docs; here are the 25 answers.

## na-01
Answer: 10 listeners per single event by default. It is not a hard cap: more listeners can still be added, but Node prints a trace warning to stderr ("possible EventEmitter memory leak", named `MaxListenersExceededWarning`). Change the limit per emitter with `emitter.setMaxListeners(n)` (`0` or `Infinity` means unlimited), or for all emitters with `events.defaultMaxListeners`. The per-emitter setting takes precedence.
Sources: events.md:1150-1201, events.md:1009-1024

## na-02
Answer: 511 (not 512). The actual queue length is determined by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If `delay` is larger than `2147483647` or less than `1`, it is set to `1` (millisecond). Non-integer delays are truncated to an integer.
Sources: timers.md:234-243

## na-04
Answer: 5 seconds (`server.keepAliveTimeout` defaults to `5000` ms), counted from when the last response finished being written; the socket is then destroyed. A value of `0` disables the keep-alive timeout. Changing the value only affects new connections.
Sources: http.md:1913-1933, http.md:3548-3552

## na-05
Answer: 16 KiB (16384 bytes). Yes, it changed: v13.13.0 raised the default from 8 KiB to 16 KiB. It is configurable with `--max-http-header-size`, or per server or client request with the `maxHeaderSize` option.
Sources: cli.md:1594-1606, http.md:3553-3556, http.md:3749-3764

## na-06
Answer: `cost` (alias `N`; only one of the two may be specified) must be a power of two greater than one. The default is `16384`. It is also an error when approximately `128 * N * r > maxmem`, where `maxmem` defaults to `32 * 1024 * 1024`.
Sources: crypto.md:5158-5167

## na-07
Answer: Exit code `9` (Invalid Argument). It is also used when an option requiring a value was provided without one.
Sources: process.md:4354-4355

## na-08
Answer: `65536` bytes (64 KiB) for normal streams. Object mode does differ: the default is `16`, counted in objects. `highWaterMark` is a threshold, not a strict memory limit. Specific streams can have their own default; for example, the `highWaterMark` of an fs write stream defaults to `16384`.
Sources: stream.md:3456-3468, stream.md:3597-3600, stream.md:3973-3976, stream.md:349-381, fs.md:336-339

## na-09
Answer: Round-robin (`cluster.SCHED_RR`) by default: the primary process listens, accepts new connections and distributes them across the workers, with some built-in smarts to avoid overloading a worker. It is not the same on every OS, because Windows is the exception. The alternative method has the primary create the listen socket and send it to interested workers, which accept connections directly (`SCHED_NONE` leaves scheduling to the operating system). Override the default with `cluster.schedulingPolicy` or `NODE_CLUSTER_SCHED_POLICY` (`rr` or `none`), before the first worker is spawned or `.setupPrimary()` is called.
Sources: cluster.md:98-115, cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, so an undeclared option throws an error (`ERR_PARSE_ARGS_UNKNOWN_OPTION`). With `strict: false`, unknown arguments do not cause an error.
Sources: util.md:1509-1512, errors.md:2418-2427

## na-11
Answer: `'ax'`, which is like `'a'` but fails if the path exists. `'ax+'` is the equivalent for reading and appending.
Sources: fs.md:8286-8294

## na-12
Answer: `0o200` (`fs.constants.S_IWUSR`).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, which passes an array of certification authority authorization (CAA) records to the callback. The promise version is `dnsPromises.resolveCaa(hostname)`.
Sources: dns.md:592-615, dns.md:1293-1305

## na-14
Answer: 21. Setting a URL's port to its protocol's default makes the `port` value the empty string (`''`).
Sources: url.md:383-398

## na-15
Answer: `'iso-8859-2'`. It is listed among the encodings supported by default with full ICU data, and is not in the lists for `small-icu` builds or builds with ICU disabled.
Sources: util.md:1983-1991, util.md:2025-2038

## na-16
Answer: It uses the pool when `size` is less than half the pool size (`Buffer.poolSize >>> 1`), which is 4 KiB by default. The pool, `Buffer.poolSize`, is `8192` bytes by default and can be modified. The docs are inconsistent about the exact boundary: some passages say "less than" half, others "less than or equal to" half.
Sources: buffer.md:826-838, buffer.md:867-872, buffer.md:1496-1505, buffer.md:5479-5483

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1175-1182

## na-18
Answer: It introduces a race condition, since other processes may change the file's state between the check and the `fs.open()`, `fs.readFile()` or `fs.writeFile()` call. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists()` is also deprecated, and its callback is inconsistent with other Node.js callbacks (a single boolean, no `err`). Check for existence only if the file won't be used directly.
Sources: fs.md:2728, fs.md:2745-2758, fs.md:2857-2863

## na-19
Answer: The test runner CLI defaults to `os.availableParallelism() - 1` test files, adjustable with `--test-concurrency`. Yes, it changes: with `--experimental-test-isolation=none`, that flag is ignored and concurrency is one. The programmatic `run()` API is different: its `concurrency` option defaults to `false`, meaning one file at a time.
Sources: cli.md:2274-2286, cli.md:1129-1141, test.md:449-467, test.md:1273-1279

## na-20
Answer: No. `path.basename` treats the extension as case-sensitive even on Windows: `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED
The docs never mention GraphQL or MongoDB; they cover only generic HTTP and TCP modules and, for databases, the `node:sqlite` module.
Sources: http.md:8-16, sqlite.md:1-25 (plus a keyword search of all documents)

## na-22
Answer: NOT DOCUMENTED
The docs never mention Kubernetes or PostgreSQL; the only database module they describe is `node:sqlite`, which is for SQLite databases and requires the `--experimental-sqlite` flag.
Sources: sqlite.md:1-25 (plus a keyword search of all documents)

## na-23
Answer: NOT DOCUMENTED
The docs describe `server.maxConnections` as an integer threshold at which connections are closed (or, in cluster mode, routed to another worker), and say that since v21.0.0 `0` drops all incoming connections where it was previously interpreted as `Infinity`, but they state no default.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED
The docs describe only a browser-compatible `WebSocket` global and an HTTP `'upgrade'` example that writes a raw 101 handshake response and echoes socket data, not a built-in WebSocket server or how to implement one.
Sources: globals.md:1150-1168, http.md:4229-4236, http.md:706-767

## na-25
Answer: NOT DOCUMENTED
The docs state no maximum body size for `http.createServer`; they give a header size limit (`maxHeaderSize`, 16 KiB) and a time limit for receiving the entire request (`requestTimeout`, `300000` ms), and note that the HTTP interface never buffers entire requests.
Sources: http.md:12-16, http.md:3517-3577