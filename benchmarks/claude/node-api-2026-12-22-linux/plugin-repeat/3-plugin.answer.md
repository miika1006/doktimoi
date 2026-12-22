## na-01
Answer: The default is 10 listeners for any single event. It is not a hard cap: the emitter still lets you add more listeners, but it prints a trace warning to stderr about a "possible EventEmitter memory leak". You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. That value must be a positive number, or a `RangeError` is thrown.
Sources: events.md:1156-1161, events.md:1168-1172

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: The default `server.keepAliveTimeout` is 5000 ms (5 seconds) of inactivity after the server finishes writing the last response. Then the socket is destroyed. If new data arrives first, the regular `server.timeout` resets. A value of 0 turns off the keep-alive timeout. Changing the value only affects new connections. The `https.Server` default is also 5000.
Sources: http.md:1919-1933, https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with the `--max-http-header-size` CLI option, or with the `maxHeaderSize` option per server or per client request. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3757-3764, http.md:3553-3559, cli.md:1594-1606

## na-06
Answer: `cost` must be a power of two greater than one. The default is 16384. This applies to both `crypto.scrypt` and `crypto.scryptSync`.
Sources: crypto.md:5159-5160, crypto.md:5242-5244

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects. `stream.getDefaultHighWaterMark(objectMode)` returns these values.
Sources: stream.md:3464-3468, stream.md:3973-3981

## na-09
Answer: By default, connections are distributed round-robin (`SCHED_RR`). The primary process accepts connections and spreads them across the workers, with some built-in logic to avoid overloading a worker. This is not the same on every OS: round-robin is the default everywhere except Windows. Windows will change to `SCHED_RR` once libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:98-105, cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode it throws `ERR_PARSE_ARGS_UNKNOWN_OPTION` for an argument not configured in `options`. It also throws when an argument does not match its configured `type`. With `strict: false`, unknown options do not cause this error.
Sources: util.md:1509-1512, errors.md:2426-2429

## na-11
Answer: `'ax'`, which works like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag (`O_EXCL`) might not work on network file systems.
Sources: fs.md:8283-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2254-2264

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It resolves CAA records, for example `[{critical: 0, iodef: 'mailto:pki@example.com'}, …]`.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: 21.
Sources: url.md:388-398

## na-15
Answer: `'iso-8859-2'` (in the table of encodings supported with full ICU data).
Sources: util.md:1988-1993

## na-16
Answer: `Buffer.allocUnsafe(size)` uses the internal pool when `size` is less than or equal to half of `Buffer.poolSize`. `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc` never uses the pool.
Sources: buffer.md:832-838, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options such as `--max-old-space-size` are not supported in a Worker's `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1175-1185

## na-18
Answer: It creates a race condition: other processes may change the file's state between the check and the `open`/`readFile`/`writeFile` call. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated; use `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2728, fs.md:2754-2782

## na-19
Answer: The default is `os.availableParallelism() - 1` test files at once. Yes, it changes: if `--experimental-test-isolation` is set to `'none'`, the `--test-concurrency` flag is ignored and concurrency is 1. In that mode all test files run in the current process.
Sources: cli.md:2283-2286, test.md:1294-1297

## na-20
Answer: No. `basename` compares the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`. This is true even though Windows normally treats file names case-insensitively.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB at all.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The documents give no default value. They say only that when the `maxConnections` threshold is reached, Node closes the connection (or, in cluster mode, routes it to another worker by default). Since v21.0.0, setting it to 0 drops all incoming connections; before that, 0 was treated as Infinity.
Sources: net.md:612-621

## na-24
Answer: NOT DOCUMENTED. The documents describe only a browser-compatible `WebSocket` client (added in v22.5.0). They also include an HTTP `'upgrade'` example that writes a 101 handshake by hand and echoes the socket back, but there is no WebSocket server API.
Sources: http.md:4229-4236, http.md:769-808

## na-25
Answer: NOT DOCUMENTED. The documents give no default request body size limit. They document only related limits: `maxHeaderSize`, which defaults to 16 KiB, and `maxRequestsPerSocket`, which defaults to 0 (no limit).
Sources: http.md:3517-3559, http.md:1882-1891, http.md:1430-1443