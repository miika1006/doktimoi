Twenty of the 25 questions are answered by the docs. Five are not documented: na-21, na-22, na-23, na-24 and na-25. One answer (na-16) rests on docs that contradict themselves.

## na-01
Answer: By default an event can have up to 10 listeners. It is not a hard cap: you can add more, but Node prints a trace warning to stderr about a "possible EventEmitter memory leak". You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. The per-emitter setting takes precedence. Setting the default to something that is not a positive number throws a `RangeError`.
Sources: events.md:1150-1172

## na-02
Answer: The backlog defaults to 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are cut down to an integer.
Sources: timers.md:240-243, timers.md:273-276

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds). A value of 0 turns the keep-alive timeout off. Changing it only affects new connections, not existing ones.
Sources: http.md:1913-1933

## na-05
Answer: The default is 16 KiB. It changed in v13.13.0, when it was raised from 8 KiB. You can set it with `--max-http-header-size`, and override it per server or per request with the `maxHeaderSize` option. `http.maxHeaderSize` lets you read the current value.
Sources: cli.md:1594-1606; http.md:3749-3764

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one, and the default is 16384. You can give `cost` or `N`, but not both.
Sources: crypto.md:5159-5165, crypto.md:5243-5249

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: the default there is 16 objects. `stream.getDefaultHighWaterMark()` and `stream.setDefaultHighWaterMark()` read and change these defaults.
Sources: stream.md:3456-3481, stream.md:3598-3600, stream.md:3974-3976

## na-09
Answer: The default is round-robin (`SCHED_RR`). The primary process accepts connections and hands them out to the workers. This is not the default on Windows, which leaves distribution to the operating system (`SCHED_NONE`); Windows will switch to `SCHED_RR` once libuv can do it without a large performance cost. You can choose the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`).
Sources: cluster.md:98-115, cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, which throws an error on unknown arguments or on arguments that don't match their declared `type`. Set `strict: false` to allow them. `allowPositionals` defaults to `false` when `strict` is `true`, and `true` otherwise.
Sources: util.md:1509-1515

## na-11
Answer: The `'ax'` flag. It works like `'a'` (append) but fails if the path exists.
Sources: fs.md:8286-8289

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` for the promise version. It resolves CAA records.
Sources: dns.md:437, dns.md:592-611, dns.md:1293

## na-14
Answer: Port 21.
Sources: url.md:388-399

## na-15
Answer: `'iso-8859-2'`.
Sources: util.md:1991

## na-16
Answer: The pool is `Buffer.poolSize`, which defaults to 8192 bytes. `Buffer.allocUnsafe()` slices from the pool when the size is under `Buffer.poolSize >>> 1`, which is 4 KiB by default. The docs disagree on the boundary: two places say "less than", while another says "less than or equal to half". `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838, buffer.md:867-868, buffer.md:1496-1505

## na-17
Answer: `--max-old-space-size` wins. If it is set on the command line, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`. Also note that V8 options such as `--max-old-space-size` are not supported in a Worker's `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1177-1182

## na-18
Answer: It creates a race condition: another process can change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist.
Sources: fs.md:2754-2758

## na-19
Answer: By default, `os.availableParallelism() - 1` test files run at once, controlled by `--test-concurrency`. Yes, it changes without isolation: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is one. All files are then loaded into the runner process and the top-level tests run one at a time.
Sources: cli.md:2274-2286; test.md:449-465

## na-20
Answer: No. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`. The suffix is matched case-sensitively, even though Windows usually treats file names case-insensitively.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB anywhere.
Sources: none (searched the whole docs folder for "GraphQL" and "MongoDB")

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL anywhere.
Sources: none (searched the whole docs folder for "Kubernetes", "PostgreSQL" and "Postgres")

## na-23
Answer: NOT DOCUMENTED. The docs describe `server.maxConnections` as an integer threshold without giving a default. When it is reached, Node closes new connections, or in cluster mode sends them to another worker unless `server.dropMaxConnection` is `true`. Since v21.0.0, a value of 0 drops all connections; before that, 0 meant Infinity.
Sources: net.md:300-318, net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The built-in `WebSocket` is only a browser-compatible client, and the only server-side material is an `http` `'upgrade'` event example that writes a 101 handshake by hand and echoes the socket back.
Sources: globals.md:1150-1168; http.md:724-743, http.md:4229-4236; cli.md:1718-1724

## na-25
Answer: NOT DOCUMENTED. The http docs give no default limit for request body size; the only related limit is `maxHeaderSize` for headers, 16 KiB by default.
Sources: http.md (searched for "body size", "maxBodySize" and "request body"), http.md:3749-3764