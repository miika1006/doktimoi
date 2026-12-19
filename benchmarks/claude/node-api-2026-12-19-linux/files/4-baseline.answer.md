I answered all 25 questions from the docs. Six are not documented (na-21 to na-25, plus the maxConnections default in na-23). In two places the docs disagree with themselves or are incomplete, and I note this in the answer: the Buffer pool threshold (na-16) and the scrypt cost range (na-06).

## na-01
Answer: By default an EventEmitter prints a warning once more than 10 listeners are added for a single event. This is not a hard cap: more listeners can still be added, but Node writes a "possible EventEmitter memory leak" trace warning to stderr. You can change the limit per instance with `emitter.setMaxListeners(n)`; `Infinity` or `0` means unlimited. To change it for all emitters, set `events.defaultMaxListeners`. This affects existing instances too, and setting it to anything other than a positive number throws a `RangeError`. A per-instance `setMaxListeners` value takes precedence over `defaultMaxListeners`.
Sources: events.md:1018-1022, events.md:1150-1172

## na-02
Answer: The `backlog` default is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If `delay` is larger than `2147483647` or less than `1`, it is set to `1`. Non-integer delays are truncated to an integer.
Sources: timers.md:240-243, timers.md:273-276

## na-04
Answer: `server.keepAliveTimeout` defaults to `5000` ms (5 seconds) of inactivity after the last response has been written. New incoming data resets the regular inactivity timeout (`server.timeout`). A value of `0` turns the keep-alive timeout off. Changing the value only affects new connections.
Sources: http.md:1913-1933

## na-05
Answer: The default is 16 KiB (`http.maxHeaderSize`). It can be set with the `--max-http-header-size` CLI option, or overridden per server or client request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764, cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`, but only one of the two may be given) must be a power of two greater than one. The default is `16384`. The docs give no upper bound for `cost` itself. The only related limit is `maxmem`: it is an error when roughly `128 * N * r > maxmem`, and `maxmem` defaults to `32 * 1024 * 1024`. This applies to both `scrypt` and `scryptSync`.
Sources: crypto.md:5155-5167, crypto.md:5243-5247

## na-07
Answer: Exit code `9`, Invalid Argument. It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default `highWaterMark` is `65536` bytes (64 KiB). Object mode is different: there the default is `16` objects. `stream.getDefaultHighWaterMark(objectMode)` returns these defaults.
Sources: stream.md:3456-3468, stream.md:3600, stream.md:3976

## na-09
Answer: The default is round-robin (`cluster.SCHED_RR`): the primary process listens, accepts connections and hands them out to workers in turn, with some logic to avoid overloading a worker. It is not the same on every OS. Windows is the exception and uses the second approach (`SCHED_NONE`), where workers accept connections directly. Windows will switch to SCHED_RR once libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or with the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:98-115, cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, which throws an error for unknown arguments or for arguments that don't match the configured `type`. With `strict: false` it does not throw. `allowPositionals` defaults to `false` when strict is on, and `true` otherwise.
Sources: util.md:1509-1515

## na-11
Answer: `'ax'`. It works like `'a'` (append) but fails if the path exists.
Sources: fs.md:8289

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner). On Windows, only `S_IRUSR` and `S_IWUSR` are available.
Sources: fs.md:2254-2257, fs.md:7960

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It returns objects such as `{critical: 0, iodef: ...}` or `{critical: 128, issue: ...}`. You can also call `resolve()` with the record type `'CAA'`.
Sources: dns.md:606-615, dns.md:437, dns.md:1303-1305

## na-14
Answer: Port 21. If you set the port to the scheme's default, `port` becomes `''`.
Sources: url.md:383-393

## na-15
Answer: `'iso-8859-2'`. This comes from the table of encodings supported by default with full ICU data; which encodings are available depends on how Node was built.
Sources: util.md:1983-1991

## na-16
Answer: The pool (`Buffer.poolSize`) defaults to `8192` bytes. `Buffer.allocUnsafe()` (and also `Buffer.from(array)`, `Buffer.from(string)` and `Buffer.concat()`) may take memory from the pool when the size is about half of `poolSize` or less, which is 4 KiB by default. The docs disagree on the exact edge. One place says "less than `Buffer.poolSize >>> 1`". Two other places say "less than or equal to half". `Buffer.alloc()` and `Buffer.allocUnsafeSlow()` never use the pool.
Sources: buffer.md:826-838, buffer.md:868, buffer.md:1496-1502, buffer.md:5479-5483

## na-17
Answer: The command-line `--max-old-space-size` wins: if it is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`. Separately, V8 options such as `--max-old-space-size` are not supported in a Worker's `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1177-1182

## na-18
Answer: It creates a race condition, because other processes may change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it doesn't exist. The same advice applies to `fs.access()`.
Sources: fs.md:2754-2758, fs.md:1990-1994

## na-19
Answer: By default it runs `os.availableParallelism() - 1` test files at once, each in its own child process. Yes, it changes without isolation: with `--experimental-test-isolation=none`, the `--test-concurrency` flag is ignored and concurrency is one. All files are loaded into the runner process and the top-level tests run one at a time.
Sources: cli.md:2283-2286, test.md:449-467, test.md:1273-1276

## na-20
Answer: No. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`, because the suffix is compared case-sensitively, even though Windows treats file names case-insensitively.
Sources: path.md:95-105

## na-21
Answer: NOT DOCUMENTED. The documents never mention GraphQL or MongoDB.
Sources: none (I searched the whole docs folder for GraphQL and MongoDB with no matches)

## na-22
Answer: NOT DOCUMENTED. The documents never mention Kubernetes or PostgreSQL. The only database module in the standard library they describe is `node:sqlite`.
Sources: none (I searched the whole docs folder for Kubernetes, PostgreSQL and Postgres with no matches)

## na-23
Answer: NOT DOCUMENTED. The docs give no default for `server.maxConnections`. They only say that when the limit is reached, the connection is closed (or, in cluster mode, routed to another worker unless `dropMaxConnection` is set) and a `'drop'` event is emitted. Since v21.0.0, setting it to `0` drops all connections; before that, `0` meant `Infinity`.
Sources: net.md:601-631, net.md:307-309

## na-24
Answer: NOT DOCUMENTED. The built-in `WebSocket` is described only as a browser-compatible client, a global since v22.0.0 (`--no-experimental-websocket` turns it off). The only server-side material is an `http` `'upgrade'` example that writes a raw 101 handshake to the socket and echoes data back. There are no docs for building a WebSocket server.
Sources: globals.md:1150-1168, http.md:4229-4236, http.md:725-743

## na-25
Answer: NOT DOCUMENTED. The http docs give no default limit on request body size. Related limits they do give are header size (16 KiB, `maxHeaderSize`) and the timeouts (`requestTimeout`, `headersTimeout`). For responses, they suggest setting `Content-Length` to limit the body size.
Sources: http.md:429, http.md:3749-3764, http.md:3521-3562