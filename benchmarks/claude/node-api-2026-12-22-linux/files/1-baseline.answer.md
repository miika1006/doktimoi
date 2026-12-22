I found answers for 20 of the 25 questions; the other 5 (na-21 to na-25) are not covered by the docs. Answers follow.

## na-01
Answer: By default an `EventEmitter` allows up to 10 listeners for any single event. It is not a hard cap: you can add more, but Node prints a trace warning to stderr about a "possible EventEmitter memory leak". You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`, which must be a positive number or a `RangeError` is thrown. `setMaxListeners` takes precedence over `defaultMaxListeners`.
Sources: events.md:1150-1172

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, Node sets it to 1. Non-integer delays are truncated to an integer.
Sources: timers.md:240-243, timers.md:273-276

## na-04
Answer: The default `server.keepAliveTimeout` is 5000 ms (5 seconds). A value of 0 turns the keep-alive timeout off. Changing it only affects new connections.
Sources: http.md:1913-1933, http.md:3548-3552

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with `--max-http-header-size` or with the `maxHeaderSize` option per server or request. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606, http.md:3749-3764, http.md:3553-3556

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. Only one of `cost` and `N` may be given.
Sources: crypto.md:5159-5163, crypto.md:5243-5247

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects.
Sources: stream.md:3456-3468, stream.md:3600, stream.md:3976

## na-09
Answer: The default is round-robin (`SCHED_RR`): the primary process accepts connections and spreads them across the workers. It is not the same on every OS. On Windows the default is `SCHED_NONE`, where the OS decides. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`).
Sources: cluster.md:98-115, cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, which throws an error for unknown arguments or for values that don't match the declared `type`. Setting `strict: false` turns this off. `allowPositionals` defaults to `false` when `strict` is `true`, and to `true` otherwise.
Sources: util.md:1509-1515

## na-11
Answer: Use `'ax'`, which is like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending.
Sources: fs.md:8289-8294

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`. The promise version is `dnsPromises.resolveCaa(hostname)`, and `resolve` with record type `'CAA'` also works.
Sources: dns.md:437, dns.md:592, dns.md:1293

## na-14
Answer: Port 21.
Sources: url.md:393

## na-15
Answer: `'iso-8859-2'`.
Sources: util.md:1991

## na-16
Answer: Node uses the pool when `size` is less than `Buffer.poolSize >>> 1`, which is half the pool size, rounded down. Another passage on the same page says "less than or equal to half". The default `Buffer.poolSize` is 8192 bytes, so the threshold is 4 KiB. `Buffer.alloc` never uses the pool.
Sources: buffer.md:826-838, buffer.md:868, buffer.md:1496-1502

## na-17
Answer: The command-line `--max-old-space-size` wins over `resourceLimits.maxOldGenerationSizeMb`. Note also that V8 options such as `--max-old-space-size` are not supported in a Worker's `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1177-1182

## na-18
Answer: It creates a race condition: other processes can change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it doesn't exist.
Sources: fs.md:2754-2758

## na-19
Answer: By default it runs `os.availableParallelism() - 1` test files at once (the `--test-concurrency` flag). Yes, it changes: with `--experimental-test-isolation=none`, the flag is ignored and concurrency is 1. All files are imported into the runner process and the top-level tests run one at a time.
Sources: cli.md:2274-2286, test.md:449-465

## na-20
Answer: No. `basename` compares the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`. This holds even though Windows itself usually treats file names case-insensitively.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. The documents don't mention GraphQL or MongoDB anywhere.
Sources: searched all files in docs/ (keyword search, no matches)

## na-22
Answer: NOT DOCUMENTED. The documents don't mention Kubernetes deployment or a PostgreSQL client; the only database module in the docs is `node:sqlite`.
Sources: searched all files in docs/ (keyword search, no matches)

## na-23
Answer: NOT DOCUMENTED. The docs describe `server.maxConnections` as an integer threshold but give no default. Since v21.0.0, setting it to 0 drops all connections; before that, 0 meant Infinity. When the threshold is reached, Node closes the connection, or in cluster mode routes it to another worker unless `dropMaxConnection` is set.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The docs only describe a browser-compatible `WebSocket` client global, which is stable since v22.4.0 and can be turned off with `--no-experimental-websocket`. They also show HTTP `Upgrade` handling, but no built-in WebSocket server API.
Sources: globals.md:1150-1168, http.md:4229-4236, http.md:738-795

## na-25
Answer: NOT DOCUMENTED. The docs give no default limit on request body size for `http.createServer`. They only give limits for headers (`maxHeaderSize`, 16 KiB by default) and timeouts.
Sources: http.md:3540-3556, http.md:3749-3764