All 25 questions are answered below. Five are not covered by the docs: na-21, na-22, na-23, na-24 and na-25.

## na-01
Answer: By default an `EventEmitter` prints a warning when more than 10 listeners are added for one event. It is not a hard cap: the warning is there to help find memory leaks. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, where `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, but a per-emitter `setMaxListeners` value takes precedence over it.
Sources: events.md:1018-1022, events.md:1150-1166

## na-02
Answer: 511 (not 512). The actual queue length is decided by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer.
Sources: timers.md:240-243, timers.md:273-276

## na-04
Answer: 5000 ms (5 seconds) by default (`server.keepAliveTimeout`, or the `keepAliveTimeout` option of `createServer`). A value of `0` turns the keep-alive timeout off. Changing it only affects new connections.
Sources: http.md:1913-1933, http.md:3548-3552

## na-05
Answer: 16 KiB (16384 bytes). It can be changed with `--max-http-header-size` or the per-server or per-request `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606, http.md:3553-3556, http.md:3749-3764

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one, and the default is 16384. You may give only one of `cost` and `N`.
Sources: crypto.md:5155-5165

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: 65536 bytes (64 KiB). Object mode differs: there the default is 16, and `highWaterMark` counts objects rather than bytes.
Sources: stream.md:3464-3468, stream.md:352, stream.md:3600, stream.md:3976

## na-09
Answer: By default it uses round-robin (`SCHED_RR`): the primary process accepts connections and spreads them across the workers. This is the default on every OS except Windows, which leaves distribution to the OS (`SCHED_NONE`) until libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`).
Sources: cluster.md:98-109, cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, which throws an error on unknown arguments or on arguments that don't match the configured `type`. Set `strict: false` to allow undeclared options.
Sources: util.md:1509-1512

## na-11
Answer: `'ax'`, which is like `'a'` (append) but fails if the path exists.
Sources: fs.md:8289

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` / `resolver.resolveCaa()`. The matching `resolve()` record type is `'CAA'`.
Sources: dns.md:437, dns.md:592, dns.md:1293

## na-14
Answer: Port 21.
Sources: url.md:393

## na-15
Answer: `'iso-8859-2'`.
Sources: util.md:1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the pre-allocated internal pool only when `size` is less than `Buffer.poolSize >>> 1`, i.e. half the pool size (elsewhere the docs say "less than or equal to half"). That is 4 KiB with the default pool size. `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:825-838, buffer.md:868, buffer.md:1496-1505

## na-17
Answer: `--max-old-space-size` wins. If it is set on the command line, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1175-1182

## na-18
Answer: It creates a race condition: other processes may change the file's state between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it doesn't exist. `fs.exists()` itself is also deprecated (`fs.existsSync()` is not).
Sources: fs.md:2754-2758, fs.md:5540-5542

## na-19
Answer: By default the runner executes `os.availableParallelism() - 1` test files at once (`--test-concurrency`). Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is one.
Sources: cli.md:2274-2286, test.md:451-463

## na-20
Answer: No. `basename` treats the suffix as case-sensitive even though Windows treats file names case-insensitively. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. The docs never mention GraphQL or MongoDB, and no built-in module for either is described.
Sources: grep of all 62 docs/*.md files (no matches)

## na-22
Answer: NOT DOCUMENTED. The docs never mention Kubernetes or PostgreSQL. The only built-in database module documented is `sqlite` (sqlite.md).
Sources: grep of all 62 docs/*.md files (no matches)

## na-23
Answer: NOT DOCUMENTED. The docs describe `server.maxConnections` without a default: when the connection count reaches it, the connection is closed, or in cluster mode routed to another worker. Since v21.0.0, setting it to `0` drops all connections; before that, `0` meant `Infinity`.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. The docs describe only a global browser-compatible `WebSocket` client, which can be turned off with `--no-experimental-websocket`. No built-in WebSocket server is documented.
Sources: globals.md:1150-1168

## na-25
Answer: NOT DOCUMENTED. The docs give no default request-body size limit for `http.createServer`. The documented limits cover headers (`maxHeaderSize`, 16 KiB) and timeouts.
Sources: http.md:3540-3559, http.md:429