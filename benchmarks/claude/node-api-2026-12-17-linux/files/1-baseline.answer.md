I found answers for 20 of the 25 questions. Five aren't covered by the docs: na-21, na-22, na-23, na-24 and na-25.

## na-01
Answer: The default is 10 listeners for any single event. Adding more prints a "possible EventEmitter memory leak" warning to stderr, but it is not a hard cap: the extra listeners are still added. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. The per-emitter setting takes precedence, and a value that is not a positive number throws a `RangeError`.
Sources: events.md:1150-1172, events.md:1018

## na-02
Answer: 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than `2147483647` or less than `1`, it is set to `1`. Non-integer delays are truncated to an integer.
Sources: timers.md:236-245, timers.md:275-276

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds). Setting it to `0` turns the keep-alive timeout off. A new value only affects new connections, not existing ones.
Sources: http.md:1913-1933

## na-05
Answer: The default limit is 16 KiB. It changed in v13.13.0, which raised the default from 8 KiB to 16 KiB. You can configure it with `--max-http-header-size`, or with the `maxHeaderSize` option for individual servers and requests.
Sources: http.md:3749-3764, cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one, and the default is `16384`. You may specify only one of `cost` and `N`.
Sources: crypto.md:5130, crypto.md:5157-5164

## na-07
Answer: Exit code `9` (Invalid Argument). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default is `65536` bytes (64 KiB). Object mode differs: its default is `16` objects, because there `highWaterMark` counts objects rather than bytes.
Sources: stream.md:3456-3468, stream.md:352, stream.md:3600, stream.md:3976

## na-09
Answer: By default it uses round-robin (`SCHED_RR`): the primary process accepts connections and spreads them across the workers. It is not the same on every OS: Windows is the exception and leaves distribution to the operating system (`SCHED_NONE`). You can set the policy with `cluster.schedulingPolicy` or with the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`).
Sources: cluster.md:98-115, cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, which throws an error for unknown arguments or for values that don't match the configured `type`. Set `strict: false` to allow them.
Sources: util.md:1509-1515

## na-11
Answer: `'ax'`, which works like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending.
Sources: fs.md:8289-8294

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner). On Windows, only `S_IRUSR` and `S_IWUSR` are available.
Sources: fs.md:2257, fs.md:7919-7920, fs.md:7960

## na-13
Answer: `dns.resolveCaa(hostname, callback)`. The promise version is `dnsPromises.resolveCaa(hostname)`. It is also what `resolve()` uses for the `'CAA'` record type.
Sources: dns.md:592-613, dns.md:437, dns.md:1293-1303

## na-14
Answer: Port 21.
Sources: url.md:388-393

## na-15
Answer: `'iso-8859-2'`.
Sources: util.md:1991

## na-16
Answer: The pool's default size (`Buffer.poolSize`) is 8192 bytes, and the value can be changed. `Buffer.allocUnsafe()` takes memory from the pool only when `size` is below `Buffer.poolSize >>> 1`, which is 4 KiB with the default pool. The docs are inconsistent here: some passages say "less than or equal to half" the pool size. `Buffer.alloc()` and `Buffer.allocUnsafeSlow()` never use the pool.
Sources: buffer.md:826-838, buffer.md:866-870, buffer.md:1496-1505, buffer.md:5479-5483

## na-17
Answer: `--max-old-space-size` wins: when the command-line flag is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1175-1182

## na-18
Answer: Checking first creates a race condition, because another process may change the file between the two calls. Instead, open, read or write the file directly and handle the error if it does not exist.
Sources: fs.md:2754-2758, fs.md:2857-2859

## na-19
Answer: With isolation on (the default), it runs up to `os.availableParallelism() - 1` test files at once, set by `--test-concurrency`. Yes, it changes: with isolation set to `'none'` the flag is ignored and concurrency is one. All files are loaded into the runner process and their top-level tests run one at a time.
Sources: cli.md:2274-2286, test.md:447-467

## na-20
Answer: No. The suffix match is case-sensitive even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-105

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB anywhere.
Sources: searched all files in docs/ (no matches); checked http.md

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL. The only database module they document is `node:sqlite`.
Sources: searched all files in docs/ (no matches); sqlite.md present

## na-23
Answer: NOT DOCUMENTED. The docs give `server.maxConnections` as an integer with no default. When the limit is reached, a non-cluster process closes new connections, and a cluster process routes them to another worker unless `server.dropMaxConnection` is `true`. Since v21.0.0, a value of `0` drops all incoming connections; before that it meant `Infinity`.
Sources: net.md:601-631, net.md:307-309

## na-24
Answer: NOT DOCUMENTED. The documents only describe a browser-compatible `WebSocket` client global, which is stable and can be disabled with `--no-experimental-websocket`. Beyond that they show handling of HTTP upgrade requests; they give no WebSocket server API.
Sources: globals.md:1150-1168, http.md:4229-4236, http.md:1708-1711, cli.md:1724

## na-25
Answer: NOT DOCUMENTED. The http docs give default limits for header size (16 KiB) and for timeouts, but no default maximum size for request bodies.
Sources: http.md (searched for body size/limits), http.md:3749-3764