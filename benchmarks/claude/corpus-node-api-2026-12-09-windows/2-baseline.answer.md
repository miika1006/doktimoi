## na-01
Answer: The default is 10 listeners per event. It is not a hard cap: Node still adds more listeners, but prints a trace warning to stderr about a "possible EventEmitter memory leak". You can change the limit for one emitter with `emitter.setMaxListeners(n)`, which takes precedence, or for all emitters with `events.defaultMaxListeners`. That value must be a positive number, otherwise a `RangeError` is thrown.
Sources: events.md:1150-1172

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If `delay` is larger than `2147483647` or less than `1`, it is set to `1`. Non-integer delays are truncated to an integer.
Sources: timers.md:240-243, timers.md:273-276

## na-04
Answer: `server.keepAliveTimeout` defaults to `5000` ms (5 seconds). This is how long the server waits for more data after it has finished writing the last response. A value of `0` disables the timeout. A change only affects new connections.
Sources: http.md:1913-1933

## na-05
Answer: The default is 16 KiB (16384 bytes). It changed in v13.13.0, when the default rose from 8 KiB to 16 KiB. You can change it with `--max-http-header-size`, or per server or request with the `maxHeaderSize` option.
Sources: cli.md:1594-1606, http.md:3553-3556, http.md:3749-3764

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is `16384`. Only one of `cost` and `N` may be given.
Sources: crypto.md:5159-5163, crypto.md:5243-5247

## na-07
Answer: Exit code `9` (Invalid Argument) means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default is `65536` (64 KiB). Object mode streams use `16` (objects) instead.
Sources: stream.md:3456-3468, stream.md:3600, stream.md:3976

## na-09
Answer: The default is round-robin (`SCHED_RR`). The primary process accepts connections and spreads them across the workers. This is the default on every OS except Windows, where the default leaves distribution to the operating system (`SCHED_NONE`). You can change it with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable.
Sources: cluster.md:98-109, cluster.md:879-894

## na-10
Answer: Yes, by default. `strict` defaults to `true`, so an error is thrown for unknown arguments or for values that do not match the configured `type`. Set `strict: false` to allow them. Positionals are then also allowed by default.
Sources: util.md:1509-1515

## na-11
Answer: `'ax'` works like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading and appending.
Sources: fs.md:8289-8294

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner). On Windows, only `S_IRUSR` and `S_IWUSR` are available.
Sources: fs.md:2257, fs.md:7919-7960

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)`, resolves `CAA` records.
Sources: dns.md:437, dns.md:592-611, dns.md:1293-1303

## na-14
Answer: Port 21.
Sources: url.md:393

## na-15
Answer: `'iso-8859-2'`.
Sources: util.md:1991

## na-16
Answer: The pool is used when `size` is less than or equal to half of `Buffer.poolSize`, that is `Buffer.poolSize >>> 1`. The documents also word this as "less than" in one place. `Buffer.poolSize` defaults to `8192` (8 KiB), so the threshold is 4 KiB. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838, buffer.md:868, buffer.md:1496-1502

## na-17
Answer: `--max-old-space-size` wins. It overrides `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1175-1182

## na-18
Answer: It creates a race condition, because another process may change the file between the two calls. Open, read or write the file directly and handle the error if it does not exist.
Sources: fs.md:2754-2758 (same text at fs.md:1990-1994)

## na-19
Answer: The default is `os.availableParallelism() - 1` test files at once, controlled by `--test-concurrency`. Yes, it changes: with `--experimental-test-isolation=none`, the flag is ignored and concurrency is one. All files are then imported into the runner process, and top-level tests run one at a time.
Sources: cli.md:2274-2286, test.md:449-463

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. The documents contain nothing about GraphQL or MongoDB, or about built-in clients for them.
Sources: grep across docs/ (no matches)

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes deployment or a PostgreSQL client. The only built-in database module documented is `node:sqlite`.
Sources: grep across docs/ (no matches); sqlite.md (file present)

## na-23
Answer: NOT DOCUMENTED. `server.maxConnections` is documented as an integer with no default. When the limit is reached, new connections are closed or dropped, or routed to another worker in cluster mode. Since v21.0.0, `0` drops all connections; before that it meant `Infinity`.
Sources: net.md:307-309, net.md:601-631

## na-24
Answer: NOT DOCUMENTED. No built-in WebSocket server is documented. Node only provides a browser-compatible `WebSocket` client global (from v22.5.0; you can turn it off with `--no-experimental-websocket`). The `http` server `'upgrade'` event hands you the raw socket for an upgrade request, and the documents show that as an example only.
Sources: http.md:706-800, http.md:1637-1662, http.md:4229-4236, globals.md:1150-1168

## na-25
Answer: NOT DOCUMENTED. The `http` docs give no default limit on request body size. The related limits documented are `maxHeaderSize` (default 16 KiB) and `server.maxRequestsPerSocket`.
Sources: http.md:1876, http.md:3553-3556 (grep for body size/limit in http.md)