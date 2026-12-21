## na-01
Answer: The default is 10 listeners per event. It is not a hard cap: Node lets you add more listeners but prints a "possible EventEmitter memory leak" warning to stderr (`MaxListenersExceededWarning`). You can change the limit for one emitter with `emitter.setMaxListeners(n)`, which takes precedence. You can change it for all emitters with `events.defaultMaxListeners`, which must be a positive number or a `RangeError` is thrown.
Sources: events.md:1150-1173, events.md:1201

## na-02
Answer: The default backlog is 511 (not 512). The actual queue length is decided by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than `2147483647` or less than `1`, it is set to `1`. A non-integer delay is truncated to an integer.
Sources: timers.md:242-243, timers.md:275-276

## na-04
Answer: The default `server.keepAliveTimeout` is 5000 ms (5 seconds). A value of `0` turns the keep-alive timeout off. A changed value applies only to new connections.
Sources: http.md:1913-1933

## na-05
Answer: The default is 16 KiB (16384 bytes). It changed in v13.13.0, when the default went from 8 KiB to 16 KiB. You can set it with `--max-http-header-size`, or per server or request with the `maxHeaderSize` option.
Sources: cli.md:1594-1606, http.md:3749-3764, http.md:3553-3556

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is `16384`. You may pass only one of `cost` and `N`.
Sources: crypto.md:5159-5163, crypto.md:5243-5247

## na-07
Answer: Exit code `9` (Invalid Argument) means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default `highWaterMark` is `65536` bytes (64 KiB). Object mode streams differ: their default is `16` objects.
Sources: stream.md:3468, stream.md:3600, stream.md:3976

## na-09
Answer: The default is round-robin (`SCHED_RR`): the primary process accepts connections and spreads them across the workers. It is not the same on every OS. Windows is the exception, and there the default leaves distribution to the operating system (`SCHED_NONE`). You can change the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable.
Sources: cluster.md:98-111, cluster.md:884-895

## na-10
Answer: Yes, by default. `strict` defaults to `true`, which throws an error on unknown arguments and on arguments that do not match the configured `type`. Set `strict: false` to stop this. `allowPositionals` defaults to `false` when `strict` is `true`, and to `true` otherwise.
Sources: util.md:1509-1515

## na-11
Answer: `'ax'` works like `'a'` but fails if the path exists. `'ax+'` does the same for `'a+'`, so it also opens the file for reading.
Sources: fs.md:8289, fs.md:8294

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner). On Windows, only `S_IRUSR` and `S_IWUSR` are available.
Sources: fs.md:2257, fs.md:7960

## na-13
Answer: `dns.resolveCaa(hostname, callback)` returns these records; the promise version is `dnsPromises.resolveCaa(hostname)`. You can also call `resolve()` with rrtype `'CAA'`.
Sources: dns.md:437, dns.md:592-611, dns.md:1293-1303

## na-14
Answer: The URL class assumes port 21 for `ftp`, which is one of the special schemes.
Sources: url.md:393, url.md:522

## na-15
Answer: The label `latin2` resolves to `'iso-8859-2'`.
Sources: util.md:1991

## na-16
Answer: `Buffer.allocUnsafe()` takes memory from the pool only when the size is less than `Buffer.poolSize >>> 1` (half of the pool size, rounded down). Another passage says "less than or equal to half". The pool is `Buffer.poolSize`, which defaults to `8192` bytes, so the threshold is 4 KiB. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838, buffer.md:868, buffer.md:1496-1502

## na-17
Answer: `--max-old-space-size` wins. If that command-line flag is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1180-1182

## na-18
Answer: It creates a race condition, because another process may change the file between the check and the open. Open, read or write the file directly instead, and handle the error if it does not exist.
Sources: fs.md:2754-2758

## na-19
Answer: The default is `os.availableParallelism() - 1` test files at once, and you can change it with `--test-concurrency`. Yes, it changes when isolation is off: with `--experimental-test-isolation=none`, `--test-concurrency` is ignored and concurrency is one. The test files are imported into the runner process, and their top-level tests run with a concurrency of one.
Sources: cli.md:2274-2286, test.md:447-463

## na-20
Answer: No. The suffix match is case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`. This happens even though Windows normally treats file names as case-insensitive.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB anywhere.
Sources: searched all docs (*.md) for "GraphQL" and "MongoDB"; no matches

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL. The only built-in database module documented is `node:sqlite`.
Sources: searched all docs (*.md) for "Kubernetes" and "PostgreSQL"; no matches; sqlite.md exists

## na-23
Answer: NOT DOCUMENTED. The documents describe `server.maxConnections` as an integer threshold but give no default. When the threshold is reached, new connections are dropped, or routed to another worker in cluster mode unless `server.dropMaxConnection` is `true`. Since v21.0.0, setting it to `0` drops all connections; before that, `0` meant `Infinity`.
Sources: net.md:601-631, net.md:307-309

## na-24
Answer: NOT DOCUMENTED. The documents describe only a browser-compatible `WebSocket` client global, which `--no-experimental-websocket` turns off. `http.md` shows handling the HTTP `'upgrade'` event (with `Upgrade: websocket` headers) but gives no WebSocket server API.
Sources: globals.md:1150-1168, http.md:4229-4236, http.md:738-795, cli.md:1718-1724

## na-25
Answer: NOT DOCUMENTED. The documents give no default limit on the request body size. They document only a header size limit (`maxHeaderSize`, default 16 KiB) and say to set `Content-Length` to limit the response body size.
Sources: http.md:429, http.md:3553-3556, http.md:3749-3764