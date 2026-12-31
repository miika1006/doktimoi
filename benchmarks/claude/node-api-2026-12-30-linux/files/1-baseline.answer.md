## na-01
Answer: By default, 10 listeners can be registered for any single event. This is not a hard limit. An `EventEmitter` lets you add more, but writes a trace warning to stderr about a "possible EventEmitter memory leak". Change the limit per emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`; the per-emitter setting takes precedence.
Sources: events.md:1156-1172

## na-02
Answer: 511 (not 512). The actual queue length is determined by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If `delay` is larger than `2147483647` or less than `1`, it is set to `1` (ms). Non-integer delays are truncated to an integer.
Sources: timers.md:235-243

## na-04
Answer: 5 seconds (`server.keepAliveTimeout` defaults to `5000` ms), counted from when the last response has finished being written; the socket is then destroyed. A value of `0` disables the keep-alive timeout. Changing the value only affects new connections.
Sources: http.md:1913-1933, http.md:3548-3552

## na-05
Answer: 16 KiB (16384 bytes). It did change: v13.13.0 raised the default from 8 KiB to 16 KiB. You can configure it with `--max-http-header-size`, or override it per server or client request with the `maxHeaderSize` option.
Sources: cli.md:1594-1606, http.md:3553-3556, http.md:3749-3764

## na-06
Answer: `cost` (alias `N`; only one of the two may be specified) must be a power of two greater than one. The default is `16384`. It is also an error when approximately `128 * N * r > maxmem`, where `maxmem` defaults to `32 * 1024 * 1024`.
Sources: crypto.md:5158-5167

## na-07
Answer: Exit code `9` (Invalid Argument). It is also used when an option requiring a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: `65536` bytes (64 KiB) for normal streams. Object mode differs: the default is `16`, counted in objects. `highWaterMark` is a threshold, not a strict memory limit. The defaults can be changed with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:349-381, stream.md:3456-3481, stream.md:3598-3600, stream.md:3974-3976

## na-09
Answer: The default is round-robin (`cluster.SCHED_RR`) on every OS except Windows. The primary process listens on the port, accepts new connections and distributes them across the workers, with some built-in smarts to avoid overloading a worker.

The other approach is for the primary to create the listen socket and send it to interested workers, which accept connections directly. `cluster.SCHED_NONE` leaves scheduling to the operating system. You can set the policy with `cluster.schedulingPolicy` (before the first worker is spawned or `.setupPrimary()` is called) or with `NODE_CLUSTER_SCHED_POLICY` (`'rr'` or `'none'`).
Sources: cluster.md:98-115, cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, which means an error is thrown when unknown arguments are encountered, or when arguments do not match the configured `type`. Set `strict: false` to turn this off.
Sources: util.md:1509-1512

## na-11
Answer: `'ax'`, which is like `'a'` (append) but fails if the path exists. `'ax+'` is the equivalent for reading and appending.
Sources: fs.md:8286-8294

## na-12
Answer: `0o200` (`fs.constants.S_IWUSR`, write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, which passes an array of certification authority authorization records to the callback. The promise version is `dnsPromises.resolveCaa(hostname)`.
Sources: dns.md:592-615, dns.md:1293-1306

## na-14
Answer: Port 21. Setting `port` to the protocol's default port makes the `port` value the empty string.
Sources: url.md:383-393

## na-15
Answer: `'iso-8859-2'`. It is listed among the encodings supported by default with full ICU data, and does not appear in the lists for `small-icu` builds or builds with ICU disabled.
Sources: util.md:1983-1991, util.md:2025-2038

## na-16
Answer: It uses the pool only when the requested `size` is small, up to about half of `Buffer.poolSize`. The pool is `8192` bytes by default, so the threshold is 4 KiB, and `Buffer.poolSize` may be modified.

The docs disagree on the exact boundary. Some passages say "less than" `Buffer.poolSize >>> 1`, others "less than or equal to half". `Buffer.allocUnsafeSlow()` never uses the pool.
Sources: buffer.md:826-838, buffer.md:867-869, buffer.md:1496-1505, buffer.md:5479-5483

## na-17
Answer: `--max-old-space-size` wins. If the command-line argument is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1175-1182

## na-18
Answer: It introduces a race condition, because other processes may change the file's state between the two calls. Instead, open, read or write the file directly and handle the error raised if it does not exist.

`fs.exists()` is also deprecated, in favour of `fs.stat()` or `fs.access()`. Its callback is inconsistent with other Node.js callbacks, taking a single boolean and no `err`.
Sources: fs.md:2728, fs.md:2745-2758

## na-19
Answer: With the test runner CLI, the default is `os.availableParallelism() - 1` test files, configurable with `--test-concurrency`. It does change with isolation off: if `--experimental-test-isolation` is `'none'`, that flag is ignored and concurrency is one.

The programmatic `run()` function is different. Its `concurrency` option defaults to `false`, meaning one test file at a time.
Sources: cli.md:2274-2286, test.md:449-463, test.md:1273-1279

## na-20
Answer: No. `path.basename` treats the suffix as case-sensitive, even though Windows usually treats file names as case-insensitive. For example, `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. The documents never mention GraphQL or MongoDB; the nearest topics are the generic HTTP client (`http.request`) and a built-in module for SQLite databases (`node:sqlite`).
Sources: http.md:3766-3768, sqlite.md:14 (plus a keyword search of all documents)

## na-22
Answer: NOT DOCUMENTED. The documents never mention Kubernetes or PostgreSQL; the only database module they describe is `node:sqlite`, for SQLite.
Sources: sqlite.md:14 (plus a keyword search of all documents)

## na-23
Answer: NOT DOCUMENTED. The docs describe `server.maxConnections` as an integer threshold but state no default; they say only that `0` drops all incoming connections since v21.0.0, and was previously interpreted as `Infinity`.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. The docs describe no built-in WebSocket server; they cover only a browser-compatible `WebSocket` global, the HTTP server `'upgrade'` event with a raw-socket handshake and echo example (no WebSocket framing), and HTTP/2 extended CONNECT as a possible tunnel for WebSockets.
Sources: globals.md:1150-1168, http.md:725-767, http.md:1637-1662, http.md:4229-4236, http2.md:3729-3740

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` options list no request body size limit or default; they limit only header size (`maxHeaderSize`, 16 KiB) and the time to receive the entire request (`requestTimeout`, 300000 ms), and the docs say the HTTP interface never buffers entire requests.
Sources: http.md:14-16, http.md:3517-3577