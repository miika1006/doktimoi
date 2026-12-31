## na-01
Answer: By default, 10 listeners can be registered per single event. It is not a hard cap: more can be added, but Node.js writes a trace warning to stderr about a "possible EventEmitter memory leak". Change the limit per instance with `emitter.setMaxListeners(n)`, which takes precedence, or for all instances with `events.defaultMaxListeners`.
Sources: events.md:1150-1173

## na-02
Answer: 511 (not 512). The actual queue length is determined by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If `delay` is larger than `2147483647` or less than `1`, it is set to `1` (ms). Non-integer delays are truncated to an integer.
Sources: timers.md:235-243

## na-04
Answer: 5000 ms (5 seconds) of inactivity after the last response is written, then the socket is destroyed (`server.keepAliveTimeout`). A value of `0` disables the keep-alive timeout. Changes affect only new connections.
Sources: http.md:1913-1935, http.md:3548-3552

## na-05
Answer: 16 KiB (16384 bytes). Yes, it changed: v13.13.0 raised the default from 8 KiB to 16 KiB. The error docs also record that the maximum was set to 8 KiB in v11.4.0/v10.15.0. Configure it with `--max-http-header-size`, or per server or client request with the `maxHeaderSize` option.
Sources: cli.md:1594-1607, http.md:3749-3764, http.md:3553-3556, errors.md:3287-3303

## na-06
Answer: `cost` (alias `N`; only one of the two may be specified) must be a power of two greater than one. The default is `16384`. It is also an error when (approximately) `128 * N * r > maxmem`, where `maxmem` defaults to `32 * 1024 * 1024`.
Sources: crypto.md:5157-5169

## na-07
Answer: Exit code `9` (Invalid Argument). It means either an unknown option was specified, or an option requiring a value was provided without one.
Sources: process.md:4354-4355

## na-08
Answer: The default is `65536` bytes (64 KiB). Object mode does differ: the default is `16`, counted in objects. `highWaterMark` is a threshold, not a strict memory limit. Some APIs set their own default, e.g. certain fs options use `16384`.
Sources: stream.md:3456-3468, stream.md:3598-3600, stream.md:3974-3976, stream.md:349-354, stream.md:378-381, fs.md:339, fs.md:2676

## na-09
Answer: By default it uses round-robin (`cluster.SCHED_RR`): the primary process listens, accepts connections and distributes them across the workers, with some built-in smarts to avoid overloading a worker. This is the default on all operating systems except Windows. The other method (`cluster.SCHED_NONE`) leaves distribution to the operating system, with workers accepting connections directly. The policy can be set through `cluster.schedulingPolicy` (before the first worker is spawned or `.setupPrimary()` is called) or `NODE_CLUSTER_SCHED_POLICY` (`'rr'` or `'none'`).
Sources: cluster.md:98-110, cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, so an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false`, no error is thrown for unknown arguments.
Sources: util.md:1509-1512, errors.md:2418-2427

## na-11
Answer: `'ax'`: like `'a'` (append, creating the file if it does not exist) but fails if the path exists. `'ax+'` is the variant that also allows reading.
Sources: fs.md:8286-8294

## na-12
Answer: `0o200` (`fs.constants.S_IWUSR`, write by owner).
Sources: fs.md:2248-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, which passes an array of certification authority authorization (CAA) records to the callback. The promise version is `dnsPromises.resolveCaa(hostname)`.
Sources: dns.md:592-616, dns.md:437, dns.md:1293

## na-14
Answer: Port 21. It applies when the `port` value is an empty string; setting the port to the protocol's default makes `url.port` the empty string.
Sources: url.md:383-398

## na-15
Answer: `'iso-8859-2'`. This alias is listed for builds with full ICU data; it is not in the tables for `small-icu` builds or builds with ICU disabled.
Sources: util.md:1974-1991, util.md:2025-2040

## na-16
Answer: It uses the pool when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, i.e. 4 KiB by default). The default pool size is `8192` bytes, and it may be modified. The docs are inconsistent about the exact boundary: some passages say "less than" half, others "less than or equal to" half.
Sources: buffer.md:826-838, buffer.md:867-869, buffer.md:1496-1505, buffer.md:5479-5483

## na-17
Answer: `--max-old-space-size` wins: if that command-line argument is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1175-1182

## na-18
Answer: Checking before `fs.open()`, `fs.readFile()` or `fs.writeFile()` introduces a race condition, because other processes may change the file's state between the two calls. Instead, open/read/write the file directly and handle the error raised if it does not exist. In addition, `fs.exists()` is deprecated, and its callback takes a single boolean rather than the usual `err` first parameter.
Sources: fs.md:2711-2758

## na-19
Answer: The test runner CLI defaults to `os.availableParallelism() - 1` files concurrently (`--test-concurrency`). Yes, it changes: with `--experimental-test-isolation=none`, the flag is ignored and concurrency is one. Exception: the programmatic `run()` API has `concurrency` defaulting to `false`, i.e. one test file at a time.
Sources: cli.md:2274-2286, cli.md:1129-1141, test.md:449-463, test.md:1273-1279

## na-20
Answer: No. `path.basename` treats the suffix as case-sensitive, even though Windows usually treats file names case-insensitively: `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED
A search of the documentation finds no mention of GraphQL or MongoDB; the only database module found is `node:sqlite`, which works with SQLite databases.
Sources: sqlite.md:1-60 (plus a keyword search of all documents)

## na-22
Answer: NOT DOCUMENTED
A search of the documentation finds no mention of Kubernetes or PostgreSQL; the only database module found is `node:sqlite`, which works with SQLite databases.
Sources: sqlite.md:1-60 (plus a keyword search of all documents)

## na-23
Answer: NOT DOCUMENTED
The docs describe `server.maxConnections` only as an integer threshold at which connections are closed (or, in cluster mode, routed to another worker by default), and note that since v21.0.0 `0` drops all incoming connections (previously it was interpreted as `Infinity`), without stating a default.
Sources: net.md:601-622, net.md:307-309

## na-24
Answer: NOT DOCUMENTED
The docs describe only a browser-compatible `WebSocket` global and the HTTP server's `'upgrade'` event, with an example that sends a raw `101` handshake response and echoes the socket's data, but no built-in WebSocket server or steps for implementing one.
Sources: globals.md:1150-1168, http.md:4229-4236, http.md:1637-1662, http.md:706-770

## na-25
Answer: NOT DOCUMENTED
The `http.createServer` options document a default limit for header size (`maxHeaderSize`, 16 KiB) and a time limit for receiving the whole request (`requestTimeout`, 300000 ms), but no request body size limit is mentioned.
Sources: http.md:3515-3590