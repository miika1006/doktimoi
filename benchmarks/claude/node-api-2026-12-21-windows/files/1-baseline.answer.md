## na-01
Answer: The default is 10 listeners per event (`events.defaultMaxListeners`). It is not a hard cap. Node still adds more listeners, but it prints a trace warning to stderr about a "possible EventEmitter memory leak". You can change the limit for one emitter with `emitter.setMaxListeners(n)`, which takes precedence over the default, or for all emitters with `events.defaultMaxListeners`. Setting the default to a non-positive number throws a `RangeError`.
Sources: events.md:1150-1172

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. A non-integer delay is truncated to an integer. A callback that is not a function throws a `TypeError`.
Sources: timers.md:240-245

## na-04
Answer: The default `server.keepAliveTimeout` is 5000 ms (5 seconds). A value of 0 disables the keep-alive timeout. Changing the value only affects new connections, not existing ones.
Sources: http.md:1913-1933, http.md:3548-3552

## na-05
Answer: The default limit is 16 KiB (16384 bytes). Yes, it changed: Node v13.13.0 raised it from 8 KiB to 16 KiB. You can change it with the `--max-http-header-size` CLI option, or per server or request with the `maxHeaderSize` option.
Sources: cli.md:1594-1606, http.md:3553-3556, http.md:3749-3764

## na-06
Answer: `cost` (alias `N`, but you may give only one of them) must be a power of two greater than one. The default is 16384. This applies to both `crypto.scrypt` and `crypto.scryptSync`.
Sources: crypto.md:5159-5163, crypto.md:5243-5247

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects. `stream.getDefaultHighWaterMark(objectMode)` returns the current default.
Sources: stream.md:3456-3468, stream.md:3600, stream.md:3976

## na-09
Answer: The default is round-robin (`SCHED_RR`). The primary process accepts connections and spreads them across the workers, with logic that avoids overloading a worker. It is not the same on every OS: Windows is the exception. There, the default is to let the OS distribute connections: the primary creates the listen socket and sends it to the workers, which accept connections themselves. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable. The setting is frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:98-115, cluster.md:885-895

## na-10
Answer: Yes, by default. The `strict` option defaults to `true`, which makes `parseArgs` throw an error on unknown arguments or on values that do not match the configured `type`. Set `strict: false` to avoid the error.
Sources: util.md:1509-1512

## na-11
Answer: `'ax'`: like `'a'` (append), but it fails if the path exists.
Sources: fs.md:8289

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner). On Windows, only `S_IRUSR` and `S_IWUSR` are available.
Sources: fs.md:2257, fs.md:7919-7920, fs.md:7960

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` for promises. It resolves `CAA` records. You can also use `resolve()` with rrtype `'CAA'`.
Sources: dns.md:437, dns.md:592-611, dns.md:1293-1303

## na-14
Answer: Port 21.
Sources: url.md:388-398

## na-15
Answer: `'iso-8859-2'`.
Sources: util.md:1991

## na-16
Answer: `allocUnsafe` uses the shared pool only for small sizes, below half of `Buffer.poolSize` (`Buffer.poolSize >>> 1`). The documents are not consistent on the exact boundary: one place says "less than" half and another says "less than or equal to" half. The default `Buffer.poolSize` is 8192 bytes, so the threshold is 4 KiB. You can change `Buffer.poolSize`. `Buffer.alloc` never uses the pool.
Sources: buffer.md:826-836, buffer.md:868, buffer.md:1496-1505

## na-17
Answer: `--max-old-space-size` wins. If you set it on the command line, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1175-1182

## na-18
Answer: It creates a race condition. Another process can change the file's state between the check and the `open`, `readFile` or `writeFile` call. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.access()` has the same warning.
Sources: fs.md:2754-2758, fs.md:1990-1994

## na-19
Answer: The default is `os.availableParallelism() - 1` test files at a time, set with `--test-concurrency`. Yes, it changes: with `--experimental-test-isolation=none`, `--test-concurrency` is ignored and concurrency is one. All files are loaded into the runner process and the top-level tests run one at a time. The default isolation mode is `'process'`.
Sources: cli.md:2274-2286, cli.md:1137-1141, test.md:449-463

## na-20
Answer: No. `basename` compares the extension case-sensitively even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-105

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB clients at all.
Sources: searched all docs for "graphql" and "mongo", with no matches

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes deployment or a PostgreSQL client. (The only built-in database module documented is `sqlite.md`.)
Sources: searched all docs for "kubernetes" and "postgres", with no matches

## na-23
Answer: NOT DOCUMENTED. `server.maxConnections` is documented as an integer with no default. When the limit is reached, the connection is closed (outside cluster mode) or routed to another worker (in cluster mode). Since v21.0.0, a value of 0 drops all connections; before that, 0 meant Infinity.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. Built-in `WebSocket` is documented only as a browser-compatible client (a global, also listed in http). For a server, the docs only describe the low-level `http.Server` `'upgrade'` event, which gives you the raw socket; they don't document a WebSocket server API.
Sources: http.md:4229-4236, globals.md:1150-1168, http.md:1637-1658

## na-25
Answer: NOT DOCUMENTED. The http docs give no default request body size limit; the only size limit documented is 16 KiB for headers (`maxHeaderSize`).
Sources: http.md (searched for body size and limit), http.md:3553-3556