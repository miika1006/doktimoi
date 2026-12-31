I've finished searching the docs and am now writing up the answers.

## na-01
Answer: 10 listeners per event by default. It is not a hard cap: more listeners can still be added, but Node prints a "possible EventEmitter memory leak" trace warning to stderr (`MaxListenersExceededWarning`) once there are more than 10. Change the limit per emitter with `emitter.setMaxListeners(n)` (`0` or `Infinity` means unlimited), or for all emitters with `events.defaultMaxListeners`. The per-emitter setting takes precedence.
Sources: events.md:1156-1201, events.md:1018-1022

## na-02
Answer: 511 (not 512). The actual queue length is determined by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If `delay` is larger than `2147483647` or less than `1`, it is set to `1` (ms). Non-integer delays are truncated to an integer.
Sources: timers.md:235-243

## na-04
Answer: 5000 ms (5 seconds) of inactivity after the last response has been written, after which the socket is destroyed (`server.keepAliveTimeout`). `0` disables the keep-alive timeout. Changing the value only affects new connections.
Sources: http.md:1913-1933, http.md:3548-3552

## na-05
Answer: 16 KiB (16384 bytes). Yes, it changed: v13.13.0 raised the default from 8 KiB to 16 KiB. An earlier change (v11.4.0 / v10.15.0) had set the `http_parser` maximum to 8 KiB. It is configurable with `--max-http-header-size`, or per server or client request with the `maxHeaderSize` option.
Sources: cli.md:1594-1606, http.md:3749-3764, http.md:3553-3556, errors.md:3287-3302

## na-06
Answer: `cost` (alias `N`; only one of the two may be specified) must be a power of two greater than one. The default is `16384`. It is also an error when (approximately) `128 * N * r > maxmem`, where `maxmem` defaults to `32 * 1024 * 1024`, so larger costs may need a higher `maxmem`.
Sources: crypto.md:5159-5167

## na-07
Answer: Exit code `9` (Invalid Argument). It is also used when an option requiring a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: 65536 bytes (64 KiB) for normal streams. Object mode does differ: the default is `16`, counted in objects. `highWaterMark` is a threshold, not a strict memory limit. The defaults can be changed with `stream.setDefaultHighWaterMark()`, and some APIs set their own default (e.g. `16384` for the `filehandle.createWriteStream`/`fs.createWriteStream` options).
Sources: stream.md:3467-3481, stream.md:3598-3600, stream.md:3974-3976, stream.md:349-381, fs.md:339, fs.md:2676

## na-09
Answer: Round-robin (`cluster.SCHED_RR`) by default: the primary process listens on the port, accepts connections and distributes them across the workers, with some built-in smarts to avoid overloading a worker. This is the default on every OS except Windows. The alternative, `cluster.SCHED_NONE`, leaves scheduling to the operating system, with workers accepting connections directly. Set the policy with `cluster.schedulingPolicy` (before the first worker is spawned or `.setupPrimary()` is called) or with `NODE_CLUSTER_SCHED_POLICY` (`'rr'` or `'none'`).
Sources: cluster.md:98-115, cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, so an error is thrown when unknown arguments are encountered (or when arguments do not match their configured `type`). Set `strict: false` to avoid the error.
Sources: util.md:1509-1515

## na-11
Answer: `'ax'`: like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag might not work with network file systems.
Sources: fs.md:8286-8294, fs.md:8337-8340

## na-12
Answer: `0o200` (`fs.constants.S_IWUSR`).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`. The promise version is `dnsPromises.resolveCaa(hostname)`.
Sources: dns.md:592-615, dns.md:1293-1305

## na-14
Answer: Port 21. Setting `port` to the protocol's default makes the `port` value the empty string (`''`).
Sources: url.md:383-398

## na-15
Answer: `iso-8859-2`. It is listed among the encodings supported by default with full ICU data. It is not in the lists for `small-icu` builds or builds with ICU disabled.
Sources: util.md:1983-1991, util.md:2025-2038

## na-16
Answer: When `size` is less than half the pool size, i.e. less than `Buffer.poolSize >>> 1` (4 KiB with the default). The pool is `8192` bytes by default, and `Buffer.poolSize` can be modified. The documents are inconsistent about the exact boundary: some passages say "less than" half, others "less than or equal to" half.
Sources: buffer.md:826-838, buffer.md:867-869, buffer.md:1496-1505, buffer.md:5479-5483

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1175-1182

## na-18
Answer: It introduces a race condition, because other processes may change the file's state between the check and the open. Instead, open/read/write the file directly and handle the error (e.g. `ENOENT`, or `EEXIST` with the `wx` flag). `fs.exists()` is also deprecated, and its callback takes a single boolean instead of the usual `err` first parameter. In general, check for existence only if the file won't be used directly.
Sources: fs.md:2728, fs.md:2745-2758, fs.md:2784-2863

## na-19
Answer: With the test runner CLI, `os.availableParallelism() - 1` files by default (`--test-concurrency`). Yes, it changes: with `--experimental-test-isolation=none`, the `--test-concurrency` flag is ignored and concurrency is one. The programmatic `run()` API differs: its `concurrency` option defaults to `false`, meaning one file at a time.
Sources: cli.md:2274-2286, cli.md:1137-1141, test.md:449-467, test.md:1273-1279

## na-20
Answer: No. `path.basename` treats the suffix as case-sensitive even on Windows: `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED
The documents never mention GraphQL or MongoDB; they only cover generic HTTP modules and, as a database module, `node:sqlite` for SQLite.
Sources: http.md:9-33, sqlite.md:9-28 (plus a text search of all documents)

## na-22
Answer: NOT DOCUMENTED
The documents never mention Kubernetes or PostgreSQL; the only database module they describe is `node:sqlite`, for SQLite.
Sources: sqlite.md:9-28 (plus a text search of all documents)

## na-23
Answer: NOT DOCUMENTED
The documents describe `server.maxConnections` as an integer threshold above which connections are closed (or, in cluster mode, routed to another worker) and note that since v21.0.0 `0` drops all connections (previously it was interpreted as `Infinity`), but they state no default.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED
The documents describe no WebSocket server API or procedure; they cover only a browser-compatible `WebSocket` global and the HTTP server's `'upgrade'` event, with an example that writes a raw `101 Web Socket Protocol Handshake` response but does not implement a WebSocket server.
Sources: globals.md:1150-1168, http.md:4229-4236, http.md:706-738, http.md:1637-1662

## na-25
Answer: NOT DOCUMENTED
The documents state no request body size limit for `http.createServer`; they give only a header size limit (16 KiB) and a 300000 ms timeout for receiving the entire request, and say the interface never buffers entire requests.
Sources: http.md:12-16, http.md:3517-3570, http.md:1828-1849