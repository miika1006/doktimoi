## na-01
Answer: By default, 10 listeners per single event. It is not a hard limit: more can still be added, but Node prints a trace warning to stderr about a "possible EventEmitter memory leak" (`MaxListenersExceededWarning`). Change the limit per emitter with `emitter.setMaxListeners(n)` (`0` or `Infinity` means unlimited), or for all emitters with `events.defaultMaxListeners`. The per-emitter setting takes precedence.
Sources: events.md:1150-1201, events.md:1009-1024

## na-02
Answer: 511 (not 512). The actual queue length is determined by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If `delay` is larger than `2147483647` or less than `1`, it is set to `1` (ms). Non-integer delays are truncated to an integer.
Sources: timers.md:235-243

## na-04
Answer: 5 seconds (`server.keepAliveTimeout` defaults to `5000` ms), counted as inactivity after the last response has been written. A value of `0` disables the keep-alive timeout. Changing the value only affects new connections, not existing ones.
Sources: http.md:1913-1933, http.md:3548-3552

## na-05
Answer: 16 KiB (16384 bytes). Yes, it changed: v13.13.0 raised the default from 8 KiB to 16 KiB. It is configurable with `--max-http-header-size`, or per server or client request with the `maxHeaderSize` option.
Sources: cli.md:1594-1606, http.md:3553-3556, http.md:3749-3764

## na-06
Answer: `cost` (alias `N`; only one of the two may be specified) must be a power of two greater than one. The default is `16384`. It is also an error when approximately `128 * N * r > maxmem`, where `maxmem` defaults to `32 * 1024 * 1024`, so larger costs may require raising `maxmem`.
Sources: crypto.md:5158-5167, crypto.md:5243-5251

## na-07
Answer: Exit code `9` (Invalid Argument). It means either an unknown option was specified, or an option requiring a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: 65536 bytes (64 KiB) by default. Object mode does differ: the default is `16`, counted in objects rather than bytes. `highWaterMark` is a threshold, not a hard limit. The defaults can be changed with `stream.setDefaultHighWaterMark()`. Some specific streams have their own default, e.g. `fs.createWriteStream` uses `16384`.
Sources: stream.md:3456-3481, stream.md:3598-3600, stream.md:3974-3976, stream.md:349-378, fs.md:2676

## na-09
Answer: By default it uses round-robin (`cluster.SCHED_RR`): the primary process listens, accepts connections and distributes them across the workers, with some built-in smarts to avoid overloading a worker. This is the default on every OS except Windows. The alternative is `cluster.SCHED_NONE`, which leaves scheduling to the operating system: the primary creates the listen socket and interested workers accept connections directly. You can set the policy with `cluster.schedulingPolicy` (before the first worker is spawned or `.setupPrimary()` is called) or with `NODE_CLUSTER_SCHED_POLICY` set to `rr` or `none`.
Sources: cluster.md:98-115, cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, so an error is thrown when unknown arguments are encountered (or when arguments do not match the configured `type`). Set `strict: false` to avoid this.
Sources: util.md:1509-1512

## na-11
Answer: `'ax'`: like `'a'` (append), but fails if the path exists. `'ax+'` does the same for reading and appending.
Sources: fs.md:8286-8294

## na-12
Answer: `0o200` (`fs.constants.S_IWUSR`, "write by owner").
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, which passes the callback an array of certification authority authorization records. The promise version is `dnsPromises.resolveCaa(hostname)`.
Sources: dns.md:592-614, dns.md:1293-1303

## na-14
Answer: Port 21. If you set `port` to the protocol's default, the `port` value becomes the empty string.
Sources: url.md:383-393

## na-15
Answer: `'iso-8859-2'`. It is listed among the encodings supported by default with full ICU data. It is not listed for `small-icu` builds or builds with ICU disabled.
Sources: util.md:1986-1991, util.md:2025-2038

## na-16
Answer: It uses the pool only when the requested `size` is less than `Buffer.poolSize >>> 1` (half the pool size, i.e. 4 KiB by default). The pool, `Buffer.poolSize`, defaults to 8192 bytes and can be modified. The docs are inconsistent at the exact boundary: one passage says "less than" half, others say "less than or equal to" half.
Sources: buffer.md:826-838, buffer.md:867-869, buffer.md:1496-1505, buffer.md:5481

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1175-1182

## na-18
Answer: It introduces a race condition, since other processes may change the file's state between the check and the `fs.open()`, `fs.readFile()` or `fs.writeFile()` call. Instead, open/read/write the file directly and handle the error raised if it does not exist. In addition, `fs.exists()` is deprecated, and its callback takes a single boolean rather than the usual `err` first parameter.
Sources: fs.md:2728, fs.md:2745-2758, fs.md:2857-2858

## na-19
Answer: With the test runner CLI, the default is `os.availableParallelism() - 1` files, adjustable with `--test-concurrency`. Yes, it changes: with `--experimental-test-isolation=none`, `--test-concurrency` is ignored and concurrency is one, with all files run in the test runner's process. The programmatic `run()` API differs: its `concurrency` defaults to `false`, meaning one test file at a time.
Sources: cli.md:2274-2286, cli.md:1129-1141, test.md:447-467, test.md:1273-1279

## na-20
Answer: No, not when the suffix is given as `.html`. `path.basename` treats the extension as case-sensitive even though Windows usually does not, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. The documents never mention GraphQL or MongoDB; the nearest material is the generic HTTP client (`http.request`) and the built-in `node:sqlite` module, which works only with SQLite databases.
Sources: http.md:3766-3768, sqlite.md:14 (plus a text search of all documents)

## na-22
Answer: NOT DOCUMENTED. The documents never mention Kubernetes or PostgreSQL; the only database module they describe is `node:sqlite`, for SQLite databases.
Sources: sqlite.md:14 (plus a text search of all documents)

## na-23
Answer: NOT DOCUMENTED. The entry for `server.maxConnections` gives only its type (integer), what happens when the threshold is reached, and that since v21.0.0 a value of `0` drops all incoming connections (previously it was interpreted as `Infinity`), but states no default.
Sources: net.md:601-621, net.md:299-309

## na-24
Answer: NOT DOCUMENTED. The documents describe no built-in WebSocket server; they mention only a browser-compatible `WebSocket` class and the HTTP server's `'upgrade'` event, whose example sends a "101 Web Socket Protocol Handshake" response and echoes raw socket data, without WebSocket key negotiation or message framing.
Sources: globals.md:1150-1168, http.md:4229-4236, http.md:725-767, http.md:1637-1662

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` options list no body-size limit; they cover only a header size limit (`maxHeaderSize`, 16 KiB) and a time limit for receiving the whole request (`requestTimeout`, 300000 ms), and the docs say the HTTP interface never buffers entire requests, so the user can stream data.
Sources: http.md:3517-3577, http.md:12-16