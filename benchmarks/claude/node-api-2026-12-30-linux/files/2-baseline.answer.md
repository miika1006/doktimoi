## na-01
Answer: The default is 10 listeners per event; adding more than 10 triggers a warning. It is not a hard cap: further listeners are still added, but a trace warning about a "possible EventEmitter memory leak" goes to stderr. Change the limit per emitter with `emitter.setMaxListeners(n)` (`0` or `Infinity` means unlimited), or for all emitters with `events.defaultMaxListeners`. The per-emitter setting takes precedence.
Sources: events.md:1009-1024, events.md:1150-1201

## na-02
Answer: 511 (not 512). The actual queue length is determined by the OS through sysctl settings, such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If `delay` is larger than `2147483647` or less than `1`, it is set to `1` (ms). Non-integer delays are truncated to an integer.
Sources: timers.md:234-243

## na-04
Answer: 5 seconds (`server.keepAliveTimeout` defaults to `5000` ms), counted as inactivity after the last response has been written; the socket is then destroyed. A value of `0` disables the keep-alive timeout. Changes only affect new connections.
Sources: http.md:1913-1933, http.md:3548-3552

## na-05
Answer: 16 KiB (16384 bytes). Yes, it changed: v13.13.0 raised the default from 8 KiB to 16 KiB. It is configurable with `--max-http-header-size`, or per server or client request with the `maxHeaderSize` option.
Sources: cli.md:1594-1606, http.md:3553-3556, http.md:3749-3764

## na-06
Answer: `cost` (alias `N`; only one of the two may be specified) must be a power of two greater than one. The default is `16384`. It is also an error when approximately `128 * N * r > maxmem` (`maxmem` defaults to `32 * 1024 * 1024`), so larger costs may require raising `maxmem`.
Sources: crypto.md:5159-5167

## na-07
Answer: Exit code `9` (Invalid Argument). It is also used when an option requiring a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: 65536 bytes (64 KiB) for normal streams. Object mode does differ: the default is `16` objects. The value is a threshold, not a strict memory limit. Specific streams can have their own default (e.g. `fs` write streams use `16384`), and the general defaults can be changed with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:349-354, stream.md:378-380, stream.md:3456-3481, stream.md:3598-3600, stream.md:3974-3976, fs.md:2676

## na-09
Answer: Round-robin (`cluster.SCHED_RR`) by default: the primary process listens, accepts connections and distributes them across the workers, with some built-in smarts to avoid overloading one. It is not the same on every OS: this is the default everywhere except Windows. In the other approach (`cluster.SCHED_NONE`), the primary passes the listen socket to interested workers, which accept connections directly, leaving distribution to the OS. Override with `cluster.schedulingPolicy` (before the first worker is spawned or `.setupPrimary()` is called) or `NODE_CLUSTER_SCHED_POLICY` (`'rr'` or `'none'`).
Sources: cluster.md:98-115, cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, so an error is thrown for unknown arguments (and for arguments that do not match the configured `type`). Set `strict: false` to avoid the error.
Sources: util.md:1509-1512

## na-11
Answer: `'ax'`: like `'a'` (append), but fails if the path exists. `'ax+'` is the equivalent for reading and appending. The exclusive flag might not work with network file systems.
Sources: fs.md:8286-8294, fs.md:8337-8340

## na-12
Answer: `0o200` (`fs.constants.S_IWUSR`).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, which resolves `CAA` records. The promise version is `dnsPromises.resolveCaa(hostname)`.
Sources: dns.md:592-614, dns.md:1293

## na-14
Answer: Port 21. It applies when the port value is an empty string; setting `port` to the protocol's default makes `url.port` the empty string.
Sources: url.md:383-398

## na-15
Answer: `'iso-8859-2'`. This alias is listed among the encodings supported by default with full ICU data; supported encodings vary by Node.js build configuration.
Sources: util.md:1979-1991

## na-16
Answer: It uses the pool when `size` is less than half the pool size (`Buffer.poolSize >>> 1`), which is 4 KiB by default. The pool defaults to 8192 bytes (`Buffer.poolSize`, modifiable). The docs are inconsistent at the exact boundary: some passages say "less than" half, others "less than or equal to" half.
Sources: buffer.md:826-838, buffer.md:867-869, buffer.md:1496-1505, buffer.md:5481

## na-17
Answer: `--max-old-space-size` wins: if set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1175-1182

## na-18
Answer: It introduces a race condition, since other processes may change the file's state between the two calls. Instead, open/read/write the file directly and handle the error raised if it does not exist. `fs.exists()` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback takes a single boolean rather than the usual `err` first parameter.
Sources: fs.md:2728, fs.md:2745-2758

## na-19
Answer: On the CLI, `--test-concurrency` defaults to `os.availableParallelism() - 1` test files. Yes, it changes: with `--experimental-test-isolation=none` the flag is ignored and concurrency is one. The programmatic `run()` API differs: its `concurrency` defaults to `false`, meaning one file at a time.
Sources: cli.md:2274-2285, cli.md:1129-1140, test.md:449-467, test.md:1273-1279

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, even though Windows usually treats file names as case-insensitive. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED
The docs never mention GraphQL or MongoDB; the only built-in database module they describe is `node:sqlite`, for SQLite databases.
Sources: sqlite.md:14-71 (plus a text search of all documents)

## na-22
Answer: NOT DOCUMENTED
The docs never mention Kubernetes or PostgreSQL; the only built-in database module they describe is `node:sqlite`, for SQLite databases.
Sources: sqlite.md:14-71 (plus a text search of all documents)

## na-23
Answer: NOT DOCUMENTED
The docs list `server.maxConnections` as an integer and describe what happens when the threshold is reached, plus that `0` drops all incoming connections since v21.0.0 (previously interpreted as `Infinity`), but they state no default.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED
The docs describe no built-in WebSocket server, only a browser-compatible `WebSocket` global and the HTTP server's `'upgrade'` event, whose example writes a raw `101` handshake response and echoes socket data without implementing a WebSocket server.
Sources: globals.md:1150-1168, http.md:725-742, http.md:1637-1662, http.md:4229-4236

## na-25
Answer: NOT DOCUMENTED
The docs state no request body size limit for `http.createServer`; they only give related limits, such as `maxHeaderSize` (16 KiB, headers only) and `requestTimeout` (300000 ms to receive the entire request).
Sources: http.md:3520-3581, http.md:1828-1849