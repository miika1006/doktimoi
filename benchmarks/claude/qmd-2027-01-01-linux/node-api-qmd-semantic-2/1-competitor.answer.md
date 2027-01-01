I found answers to 20 of the 25 questions. The other five (na-21, na-22, na-23, na-24, na-25) are not documented. For na-16 the docs disagree slightly on the pool's exact cutoff, and I note that in the answer.

## na-01
Answer: The default is 10 listeners per event (`events.defaultMaxListeners`). It is not a hard limit: the `EventEmitter` still lets you add more, but it prints a trace warning to stderr about a "possible EventEmitter memory leak". You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`, which must be a positive number or a `RangeError` is thrown. Changing the global default also affects emitters created before the change, and `setMaxListeners(n)` takes precedence over it. The warning is a `MaxListenersExceededWarning`.
Sources: events.md:1150-1182; process.md:636-638

## na-02
Answer: The default `backlog` is 511 (not 512). The queue length actually used is decided by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:409-424

## na-03
Answer: If `delay` is larger than `2147483647` or less than `1`, it is set to `1`. Non-integer delays are truncated to an integer. The default `delay` is `1`.
Sources: timers.md:234-243

## na-04
Answer: 5000 ms (5 seconds). This `keepAliveTimeout` is how long the server waits for more incoming data after it has finished writing the last response, before the socket is destroyed.
Sources: http.md:3548-3552; https.md:225-233

## na-05
Answer: The default is 16 KiB (16384 bytes), set with `--max-http-header-size`. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB. A server can override it with the `maxHeaderSize` option of `http.createServer`.
Sources: cli.md:1594-1606; http.md:3553-3556

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one, and the default is `16384`. You may give `cost` or `N`, not both. It is an error if roughly `128 * N * r > maxmem`, where `maxmem` defaults to `32 * 1024 * 1024`. `scryptSync` has the same rules.
Sources: crypto.md:5130, 5155-5167; crypto.md:5243-5251

## na-07
Answer: Exit code `9` (Invalid Argument). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4323-4327, 4354-4355

## na-08
Answer: The default highWaterMark is `65536` (64 KiB). Object mode differs: its default is `16`. You can change the defaults with `stream.setDefaultHighWaterMark()`. Some APIs set their own default, for example `fs` write streams use `16384`.
Sources: stream.md:3456-3481; fs.md:2676-2677

## na-09
Answer: By default it uses round-robin (`cluster.SCHED_RR`). The primary process listens on the port, accepts connections and hands them to workers in turn, with some built-in logic to avoid overloading a worker. This default is not the same everywhere: it applies on all operating systems except Windows. The other policy, `SCHED_NONE`, leaves distribution to the OS (the primary sends the listen socket to workers). You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:98-115; cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, which throws an error on unknown arguments or on values that don't match the configured `type`; the related error code is `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw. `allowPositionals` defaults to `false` when `strict` is `true`, and to `true` otherwise.
Sources: util.md:1509-1515; errors.md:2416-2424

## na-11
Answer: `'ax'`, which works like `'a'` (append, creating the file if it doesn't exist) but fails if the path exists. `'ax+'` is the same for reading and appending.
Sources: fs.md:8281-8294

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2256-2258

## na-13
Answer: `dns.resolveCaa(hostname, callback)`. It resolves `CAA` records, and the callback receives an array of certification authority authorization records, for example `[{critical: 0, iodef: 'mailto:pki@example.com'}, {critical: 128, issue: 'pki.example.com'}]`.
Sources: dns.md:592-615

## na-14
Answer: 21. When `port` is an empty string, the port depends on the scheme, and for "ftp" it is 21. Setting the port to the scheme's default makes `port` become `''`.
Sources: url.md:383-398

## na-15
Answer: `'iso-8859-2'`, where `'latin2'` is one of its aliases. This is in the table of encodings supported by default with full ICU data, and other Node.js builds may support different encodings.
Sources: util.md:1977-1991

## na-16
Answer: The pool is a pre-allocated internal `Buffer` of size `Buffer.poolSize`, which defaults to `8192` bytes and can be changed. `Buffer.allocUnsafe()` (and `Buffer.from(array)`, `Buffer.from(string)` and `Buffer.concat()`) take memory from the pool only when `size` is less than `Buffer.poolSize >>> 1`, which is 4 KiB with the default pool size. The docs disagree slightly on the exact cutoff: one passage says "less than or equal to half" of `Buffer.poolSize`. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838; buffer.md:867-870; buffer.md:1496-1505

## na-17
Answer: The command-line flag wins. If `--max-old-space-size` is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`. The same is true for `--max-semi-space-size` and `maxYoungGenerationSizeMb`.
Sources: worker_threads.md:1180-1185

## na-18
Answer: It creates a race condition, because other processes may change the file's state between the check and the `fs.open()`, `readFile()` or `writeFile()` call. Instead, open, read or write the file directly and handle the error if it doesn't exist. The `fs.exists()` callback is also inconsistent with other Node.js callbacks, since it has only a boolean parameter, which is one reason `fs.access()` is recommended instead.
Sources: fs.md:2745-2758

## na-19
Answer: With the CLI (`--test-concurrency`), the default is `os.availableParallelism() - 1` test files at once. If isolation is set to `'none'` (`--experimental-test-isolation`), the flag is ignored and concurrency is one. For the programmatic `run()` API, the `concurrency` option defaults to `false` (one file at a time); `true` means `os.availableParallelism() - 1`, and a number means that many processes.
Sources: cli.md:2274-2286; test.md:1271-1279

## na-20
Answer: No. Although Windows usually treats file names case-insensitively, `basename` matches the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. Searches for GraphQL and MongoDB found nothing; the only built-in database module that came up is `node:sqlite`, for SQLite databases.
Sources: sqlite.md:14-16

## na-22
Answer: NOT DOCUMENTED. Searches for Kubernetes and PostgreSQL found nothing in the documentation.
Sources: none

## na-23
Answer: NOT DOCUMENTED. `server.maxConnections` is documented as an `{integer}` with no stated default. Its section says that since v21.0.0 a value of `0` drops all incoming connections (before, `0` meant `Infinity`). When the threshold is reached, the connection is closed, or in cluster mode it is routed to another worker unless `server.dropMaxConnection` is `true`.
Sources: net.md:601-631; net.md:300-309

## na-24
Answer: NOT DOCUMENTED. The docs only describe a browser-compatible `WebSocket` client global, which is stable since v22.4.0 and can be disabled with `--no-experimental-websocket`, and the `http` server's `'upgrade'` event, which gives you the raw socket when a client requests a protocol upgrade. No built-in WebSocket server API is described.
Sources: globals.md:1155-1168; http.md:1640-1662

## na-25
Answer: NOT DOCUMENTED. No default request body size limit is described for `http.createServer`. The related defaults it does list are `maxHeaderSize` at 16384 bytes (16 KiB) and `requestTimeout` at 300000 ms for receiving the whole request.
Sources: http.md:3540-3564