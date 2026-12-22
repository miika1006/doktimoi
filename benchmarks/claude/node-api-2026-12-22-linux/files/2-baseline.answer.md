I answered all 25 from the supplied docs. Six are not documented (na-21 to na-25), and two answers come with a note: na-16 (the docs contradict themselves) and na-19 (the default depends on whether you use the CLI or `run()`).

## na-01
Answer: The default is 10 listeners per event (`events.defaultMaxListeners`). It is not a hard cap: you can add more, but Node prints a "possible EventEmitter memory leak" trace warning to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, which takes precedence over the default. You can change it for all emitters with `events.defaultMaxListeners`, which affects existing instances too. A value that is not a positive number throws a `RangeError`.
Sources: events.md:1150-1172

## na-02
Answer: 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: A delay larger than 2147483647 or smaller than 1 is set to 1. Non-integer delays are truncated to an integer.
Sources: timers.md:242-243, timers.md:275-276

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds). This is the inactivity time after the last response is written before the socket is destroyed. New data resets the regular `server.timeout`. A value of 0 disables the keep-alive timeout. Changing the value only affects new connections.
Sources: http.md:1913-1933

## na-05
Answer: The default is 16 KiB (16384 bytes). It changed in v13.13.0, from 8 KiB to 16 KiB. You can configure it with `--max-http-header-size`, or per server or request with the `maxHeaderSize` option.
Sources: cli.md:1594-1606, http.md:3553-3556, http.md:3749-3764

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. Only one of `cost` and `N` may be specified. It is an error when roughly `128 * N * r > maxmem` (the `maxmem` default is 32 × 1024 × 1024).
Sources: crypto.md:5159-5167

## na-07
Answer: Exit code 9 (Invalid Argument): either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects.
Sources: stream.md:3464-3468, stream.md:3600, stream.md:3976

## na-09
Answer: The default is round-robin: the primary process accepts connections and hands them out to workers (`cluster.SCHED_RR`). This is not the same on every OS. Windows is the exception: there the primary creates the listen socket and sends it to workers, which accept connections themselves. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`).
Sources: cluster.md:98-115, cluster.md:879-896

## na-10
Answer: Yes, by default. The `strict` option defaults to `true`, which throws an error for unknown arguments and for arguments that do not match the configured `type`. Setting `strict: false` turns this off.
Sources: util.md:1509-1512

## na-11
Answer: `'ax'`, which is like `'a'` (append) but fails if the path exists. For reading plus appending there is `'ax+'`.
Sources: fs.md:8289-8294

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner). On Windows, only `S_IRUSR` and `S_IWUSR` are available.
Sources: fs.md:2255-2257, fs.md:7919-7920, fs.md:7960

## na-13
Answer: `dns.resolveCaa(hostname, callback)`. The promise version is `dnsPromises.resolveCaa(hostname)`, and it is also available on `Resolver`. It matches the `'CAA'` record type in `resolve()`.
Sources: dns.md:437, dns.md:592, dns.md:1293

## na-14
Answer: Port 21. If you set the port to the scheme's default, `port` becomes the empty string.
Sources: url.md:383-399

## na-15
Answer: `'iso-8859-2'`.
Sources: util.md:1991

## na-16
Answer: The pool is `Buffer.poolSize`, which defaults to 8192 bytes. `Buffer.allocUnsafe()` uses it only for small sizes, but the docs contradict themselves on the exact boundary:
- Two places say "less than `Buffer.poolSize >>> 1`", which is 4 KiB with the default pool size.
- Two other places say "less than or equal to half `Buffer.poolSize`".

`Buffer.alloc()` and `Buffer.allocUnsafeSlow()` never use the pool. You can change `poolSize`.
Sources: buffer.md:826-838, buffer.md:868, buffer.md:1496-1505, buffer.md:5481-5483

## na-17
Answer: `--max-old-space-size` wins. If it is set, it overrides `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1180-1182

## na-18
Answer: Checking first creates a race condition, because another process can change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist.
Sources: fs.md:2754-2758 (fs.md:1990-1994 says the same about `fs.access()`)

## na-19
Answer: It depends on how you run the tests:
- **CLI (`--test-concurrency`):** the default is `os.availableParallelism() - 1` files at once. If `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is one.
- **Programmatic `run()`:** the `concurrency` option defaults to `false`, meaning one file at a time. `true` means `os.availableParallelism() - 1`, and a number means that many processes.
Sources: cli.md:2274-2286, test.md:1271-1279

## na-20
Answer: No. `basename` treats the suffix as case-sensitive even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:94-106

## na-21
Answer: NOT DOCUMENTED. The docs never mention GraphQL or MongoDB. The only built-in database module described is `node:sqlite` (for SQLite).
Sources: Grep of all docs/*.md for GraphQL and MongoDB; sqlite.md:1-32

## na-22
Answer: NOT DOCUMENTED. The docs never mention Kubernetes or PostgreSQL. The only database module in the standard library documentation is `node:sqlite`.
Sources: Grep of all docs/*.md for Kubernetes and PostgreSQL; sqlite.md:1-32

## na-23
Answer: NOT DOCUMENTED. The docs give no default value. They say that when the limit is reached, the connection is closed (outside cluster mode) or routed to another worker (in cluster mode, unless `server.dropMaxConnection` is set). Since v21.0.0, setting it to 0 drops all connections, where it used to mean `Infinity`.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. The docs only describe a browser-compatible WebSocket client (the global `WebSocket`, stable since v22.4.0, which you can disable with `--no-experimental-websocket`). They also mention that HTTP connections can be upgraded to other protocols such as WebSocket. There is no built-in WebSocket server API.
Sources: globals.md:1150-1168, http.md:4229-4236, http.md:1708-1711

## na-25
Answer: NOT DOCUMENTED. The docs state no default maximum request body size for `http.createServer`. The only size limit documented for incoming requests is the header limit, `maxHeaderSize` (16384 bytes by default).
Sources: http.md:3548-3556, http.md:3749-3764 (Grep of http.md and net.md for body-size limits)