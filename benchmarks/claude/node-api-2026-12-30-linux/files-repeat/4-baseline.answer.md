## na-01
Answer: By default, 10 listeners per event; adding more than 10 for a single event prints a warning. It is not a hard cap: further listeners are still added, but a "possible EventEmitter memory leak" trace warning goes to stderr. Change the limit per emitter with `emitter.setMaxListeners(n)` (`0` or `Infinity` means unlimited), or for all emitters with `events.defaultMaxListeners`. The per-emitter setting takes precedence.
Sources: events.md:1018-1024, events.md:1156-1172

## na-02
Answer: 511 (not 512). The actual queue length is determined by the OS through sysctl settings, such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If `delay` is larger than `2147483647` or less than `1`, it is set to `1` (millisecond). Non-integer delays are truncated to an integer.
Sources: timers.md:235-243

## na-04
Answer: 5 seconds (`server.keepAliveTimeout` defaults to `5000` ms), counted as inactivity after the last response has been written; the socket is then destroyed. A value of `0` disables the keep-alive timeout. Changing the value only affects new connections.
Sources: http.md:1913-1933, http.md:3548-3552

## na-05
Answer: 16 KiB (16384 bytes). Yes, it changed: v13.13.0 raised the default from 8 KiB to 16 KiB, and the maximum had earlier been set to 8 KiB in v11.4.0/v10.15.0. It is configurable with `--max-http-header-size`, or per server or client request with the `maxHeaderSize` option.
Sources: cli.md:1594-1606, http.md:3553-3556, http.md:3749-3764, errors.md:3287-3302

## na-06
Answer: `cost` (alias `N`; only one of the two may be specified) must be a power of two greater than one. The default is `16384`. It is also an error when approximately `128 * N * r > maxmem`, where `maxmem` defaults to `32 * 1024 * 1024`, so larger costs may require raising `maxmem`.
Sources: crypto.md:5158-5167, crypto.md:5242-5251

## na-07
Answer: Exit code `9` (Invalid Argument). It is also used when an option requiring a value was provided without one.
Sources: process.md:4354-4355

## na-08
Answer: 65536 bytes (64 KiB) by default. Object mode does differ: the default is `16`, counted in objects rather than bytes. `highWaterMark` is a threshold, not a limit. `stream.setDefaultHighWaterMark()` changes the defaults.
Sources: stream.md:349-353, stream.md:370-378, stream.md:3456-3481, stream.md:3598-3600, stream.md:3974-3976

## na-09
Answer: By default it uses round-robin (`cluster.SCHED_RR`): the primary process listens on the port, accepts connections and distributes them across the workers, with some built-in smarts to avoid overloading a worker. This is the default on every OS except Windows. In the other approach (`SCHED_NONE`, scheduling left to the OS), the primary creates the listen socket and sends it to interested workers, which accept connections directly. You can change the policy with `cluster.schedulingPolicy` (before the first worker is spawned or `.setupPrimary()` is called) or `NODE_CLUSTER_SCHED_POLICY` (`'rr'` or `'none'`).
Sources: cluster.md:98-115, cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, so an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false`, no error is thrown for unknown options.
Sources: util.md:1509-1512, errors.md:2418-2427

## na-11
Answer: `'ax'`: like `'a'` (open for appending) but fails if the path exists. To read as well as append, use `'ax+'`.
Sources: fs.md:8286-8294

## na-12
Answer: `0o200` (`fs.constants.S_IWUSR`, write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, which passes an array of CAA record objects to the callback. The promise version is `dnsPromises.resolveCaa(hostname)`.
Sources: dns.md:592-615, dns.md:1293-1305

## na-14
Answer: Port `21`. When the port value is an empty string, the port depends on the protocol, and for `ftp` it is 21. Setting `port` to the protocol's default makes the `port` value an empty string.
Sources: url.md:383-398

## na-15
Answer: `'iso-8859-2'` (`latin2` is listed as one of its aliases, among the encodings supported by default with full ICU data).
Sources: util.md:1979-1991

## na-16
Answer: It uses the pool when `size` is less than half of `Buffer.poolSize` (`Buffer.poolSize >>> 1`, i.e. 4 KiB by default). The pool is `8192` bytes by default, and the value may be modified. The docs are inconsistent about the exact boundary: some passages say "less than" half, others "less than or equal to" half.
Sources: buffer.md:826-838, buffer.md:867-869, buffer.md:1496-1505, buffer.md:5479-5483

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1175-1182

## na-18
Answer: It introduces a race condition, because other processes may change the file's state between the check and the open/read/write. Instead, open, read or write the file directly and handle the error (e.g. `ENOENT`, or `EEXIST` with the `'wx'` flag). `fs.exists()` is also deprecated, and its callback is inconsistent with other Node.js callbacks because it takes a single boolean and no `err`.
Sources: fs.md:2728, fs.md:2745-2758, fs.md:2784-2859

## na-19
Answer: With the test runner CLI (`--test`), the default is `os.availableParallelism() - 1` files, configurable with `--test-concurrency`. Yes, it changes: with `--experimental-test-isolation=none`, that flag is ignored and concurrency is one. The programmatic `run()` function differs: its `concurrency` option defaults to `false`, meaning one test file at a time.
Sources: cli.md:2274-2286, cli.md:1137-1141, test.md:449-467, test.md:1273-1279

## na-20
Answer: No. `path.basename` treats the suffix as case-sensitive, even though Windows usually treats file names case-insensitively. For example, `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED
The documents never mention GraphQL or MongoDB; they only cover generic building blocks such as the `node:http` client, and the only database module described is the experimental `node:sqlite`.
Sources: http.md:9-33, sqlite.md:9-28 (plus a text search of all documents)

## na-22
Answer: NOT DOCUMENTED
The documents never mention Kubernetes or PostgreSQL; the only database module described is `node:sqlite`, for SQLite databases.
Sources: sqlite.md:9-28 (plus a text search of all documents)

## na-23
Answer: NOT DOCUMENTED
The documents describe `server.maxConnections` as an integer threshold beyond which connections are closed (or, in cluster mode, routed to another worker by default), and say that since v21.0.0 a value of `0` drops all connections (previously it was interpreted as `Infinity`), but they state no default.
Sources: net.md:601-621, net.md:307-309

## na-24
Answer: NOT DOCUMENTED
The documents describe only a browser-compatible `WebSocket` global and an HTTP `'upgrade'` event, with an example that sends a 101 response and echoes raw socket data; they describe no built-in WebSocket server or how to implement the WebSocket protocol.
Sources: globals.md:1150-1168, http.md:4229-4236, http.md:725-760, http.md:1653-1662

## na-25
Answer: NOT DOCUMENTED
The documents state no maximum request body size for `http.createServer`; they give a 16 KiB default limit for request headers and a `requestTimeout` of 300000 ms for receiving the entire request, and say the HTTP interface never buffers entire requests, so the user can stream data.
Sources: http.md:12-16, http.md:3545-3577