## na-01
Answer: By default, 10 listeners per event. Adding more than 10 prints a warning. It is not a hard cap: extra listeners are still added, and Node writes a "possible EventEmitter memory leak" trace warning to stderr. Change the limit per emitter with `emitter.setMaxListeners(n)` (`0` or `Infinity` means unlimited), or for all emitters with `events.defaultMaxListeners`. The per-emitter setting takes precedence.
Sources: events.md:1156-1172, events.md:1018-1022

## na-02
Answer: 511 (not 512). The actual queue length is determined by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If `delay` is larger than `2147483647` or less than `1`, it is set to `1` (ms). Non-integer delays are truncated to an integer.
Sources: timers.md:235-243

## na-04
Answer: 5 seconds (`server.keepAliveTimeout` defaults to `5000` ms), counted as inactivity after the last response has been written; the socket is then destroyed. `0` disables the keep-alive timeout. Changing the value only affects new connections.
Sources: http.md:1913-1933, http.md:3548-3552

## na-05
Answer: 16 KiB (16384 bytes). Yes, it changed: v13.13.0 raised the default from 8 KiB to 16 KiB, and an earlier change (v11.4.0 / v10.15.0) had set the `http_parser` maximum to 8 KiB. Override it with `--max-http-header-size` or the per-server/per-request `maxHeaderSize` option.
Sources: cli.md:1594-1606, http.md:3553-3556, http.md:3759-3764, errors.md:3287-3302

## na-06
Answer: `cost` (alias `N`; only one of the two may be specified) must be a power of two greater than one. The default is `16384`. Memory also constrains it: it is an error when (approximately) `128 * N * r > maxmem`, where `maxmem` defaults to `32 * 1024 * 1024`.
Sources: crypto.md:5159-5167

## na-07
Answer: Exit code `9` (Invalid Argument). It is also used when an option requiring a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: `65536` bytes (64 KiB) for normal streams. Object mode does differ: the default is `16`, counted in objects. `highWaterMark` is a threshold, not a strict memory limit. The defaults can be changed with `stream.setDefaultHighWaterMark()`, and some specific APIs document their own default (e.g. `16384` for the `fs` write stream).
Sources: stream.md:3467-3481, stream.md:3598-3600, stream.md:3974-3976, stream.md:349-381, fs.md:2676

## na-09
Answer: By default it uses round-robin (`cluster.SCHED_RR`): the primary process listens, accepts connections and distributes them across the workers, with some built-in smarts to avoid overloading one. This is the default on all operating systems except Windows. The alternative is `cluster.SCHED_NONE`, which leaves it to the operating system: the primary creates the listen socket and sends it to interested workers, which accept connections directly. Set the policy with `cluster.schedulingPolicy` (before the first worker is spawned or `.setupPrimary()` is called) or with `NODE_CLUSTER_SCHED_POLICY` (`'rr'` or `'none'`).
Sources: cluster.md:98-115, cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, so an error is thrown for unknown arguments, and also for arguments that do not match the configured `type`. Set `strict: false` to stop this.
Sources: util.md:1509-1512, errors.md:2426-2427

## na-11
Answer: `'ax'`, which is like `'a'` (open for appending) but fails if the path exists. `'ax+'` is the variant that also allows reading.
Sources: fs.md:8286-8294, fs.md:8337-8339

## na-12
Answer: `0o200` (`fs.constants.S_IWUSR`).
Sources: fs.md:2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`. The promise version is `dnsPromises.resolveCaa(hostname)`.
Sources: dns.md:592-614, dns.md:1293-1305

## na-14
Answer: 21. It applies when the URL's `port` value is the empty string.
Sources: url.md:384-393

## na-15
Answer: `'iso-8859-2'`. It is listed among the encodings supported by default with full ICU data; it is not in the lists for `small-icu` builds or builds with ICU disabled.
Sources: util.md:1983-1991, util.md:2025-2038

## na-16
Answer: It uses the pool when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, i.e. 4 KiB by default). The pool defaults to `8192` bytes, and `Buffer.poolSize` can be modified. The docs are inconsistent at the exact boundary: some passages say "less than" half, others "less than or equal to" half.
Sources: buffer.md:826-838, buffer.md:867-869, buffer.md:1496-1505, buffer.md:5479-5483

## na-17
Answer: `--max-old-space-size` wins. If the command-line argument is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1180-1182

## na-18
Answer: It introduces a race condition, because other processes may change the file's state between the check and the `fs.open()`, `fs.readFile()` or `fs.writeFile()` call. Instead, open/read/write the file directly and handle the error. `fs.exists()` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback is non-standard, taking a single boolean and no `err`. Check for existence only if the file won't be used directly.
Sources: fs.md:2728, fs.md:2745-2758, fs.md:2857-2863

## na-19
Answer: With the CLI runner, the default is `os.availableParallelism() - 1` files, configurable with `--test-concurrency`. Yes, it changes: with `--experimental-test-isolation=none`, concurrency is one and `--test-concurrency` is ignored. The programmatic `run()` API is different: its `concurrency` option defaults to `false`, meaning one file at a time.
Sources: cli.md:2283-2286, cli.md:1137-1141, test.md:449-467, test.md:1273-1279

## na-20
Answer: No. `path.basename` treats the suffix as case-sensitive, even though Windows usually treats file names as case-insensitive. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED
The documents never mention GraphQL or MongoDB; they only cover generic HTTP clients (e.g. `http.request()`) and a built-in SQLite module, `node:sqlite`.
Sources: http.md:3766-3768, sqlite.md:9-25 (plus a keyword search of all files)

## na-22
Answer: NOT DOCUMENTED
The documents never mention Kubernetes or PostgreSQL; the only built-in database module they describe is `node:sqlite`, for SQLite databases (active development, enabled with `--experimental-sqlite`).
Sources: sqlite.md:9-25 (plus a keyword search of all files)

## na-23
Answer: NOT DOCUMENTED
The documents give only its type (integer) and what happens when the threshold is reached (the connection is closed, or in cluster mode routed to another worker by default), and note that since v21.0.0 a value of `0` drops all incoming connections, where previously it was interpreted as `Infinity`.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED
The documents describe no built-in WebSocket server; they cover a browser-compatible `WebSocket` global, and the HTTP server `'upgrade'` event with an example that answers `101` and echoes raw socket data, without WebSocket key handling or framing.
Sources: http.md:1637-1662, http.md:725-767, http.md:4229-4236, globals.md:1150-1168

## na-25
Answer: NOT DOCUMENTED
The documents state no request body size limit for `http.createServer`; they say the HTTP interface never buffers entire requests, and list only other limits, such as `maxHeaderSize` (16 KiB, headers only) and `requestTimeout` (300000 ms to receive the entire request).
Sources: http.md:12-16, http.md:3517-3577, http.md:1828-1849