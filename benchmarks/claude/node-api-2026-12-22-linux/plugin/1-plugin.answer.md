I found answers for 20 of the 25 questions. The other five (na-21, na-22, na-23, na-24, na-25) are marked NOT DOCUMENTED.

## na-01
Answer: By default, an event can have up to `10` listeners. This is not a hard cap. The emitter still adds more listeners, but prints a "possible EventEmitter memory leak" trace warning to stderr. The warning's name is `MaxListenersExceededWarning`, and it carries `emitter`, `type` and `count` properties. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. Changing `events.defaultMaxListeners` also affects emitters created before the change, but `setMaxListeners(n)` takes precedence over it. If the value is not a positive number, a `RangeError` is thrown.
Sources: events.md:1150-1182, events.md:1197-1201

## na-02
Answer: The backlog defaults to 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:409-426

## na-03
Answer: If the delay is larger than `2147483647` or less than `1`, it is set to `1`. Non-integer delays are truncated to an integer. If you leave the delay out, it defaults to `1`.
Sources: timers.md:234-248

## na-04
Answer: `server.keepAliveTimeout` defaults to `5000` ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response before destroying the socket. A value of `0` disables the keep-alive timeout. Changing the value only affects new connections. The same default applies to `https.Server`.
Sources: http.md:1919-1933, https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with the `--max-http-header-size` CLI option or the `maxHeaderSize` option on servers and requests. It did change: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764, http.md:3553-3559, cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one, and it defaults to `16384`. You may specify only one of `cost` and `N`. It is an error when roughly `128 * N * r > maxmem`, where `maxmem` defaults to `32 * 1024 * 1024`. `crypto.scryptSync` uses the same rule.
Sources: crypto.md:5155-5168, crypto.md:5242-5244

## na-07
Answer: Exit code `9` (Invalid Argument). It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default `highWaterMark` is `65536` bytes (64 KiB). Object mode is different: it defaults to `16` objects.
Sources: stream.md:3464-3468, stream.md:3973-3981

## na-09
Answer: The default is round-robin (`SCHED_RR`). The primary process accepts connections and spreads them across the workers, with some logic to avoid overloading any one worker. This default applies on every OS except Windows. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles without a large performance hit. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is effectively frozen once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
Sources: cluster.md:98-105, cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. In strict mode it also throws when an argument does not match its configured `type`.
Sources: util.md:1509-1512, errors.md:2426-2429

## na-11
Answer: `'ax'`: like `'a'`, but it fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag may not work on network file systems.
Sources: fs.md:8286-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)` returns them, and the promise version is `dnsPromises.resolveCaa(hostname)`. Both resolve CAA records.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: Port 21.
Sources: url.md:381-405

## na-15
Answer: `'iso-8859-2'`. The page lists this under "Encodings supported by default (with full ICU data)".
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe(size)` uses the shared pool when `size` is less than or equal to half of `Buffer.poolSize`. `Buffer.alloc` never uses the pool. `Buffer.poolSize` defaults to `8192` bytes, and you can change it.
Sources: buffer.md:832-838, buffer.md:1502-1505

## na-17
Answer: The `--max-old-space-size` command-line argument wins over `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options such as `--max-old-space-size` are not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1175-1187

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open, read or write. You should open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback takes a non-standard boolean-only argument.
Sources: fs.md:2728-2760

## na-19
Answer: By default, the test runner runs `os.availableParallelism() - 1` files concurrently. If isolation is set to `'none'`, the `--test-concurrency` flag is ignored and concurrency is one. In that mode all files run in the current process (the default isolation is `'process'`).
Sources: cli.md:2274-2286, test.md:1294-1297

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`. This happens even though Windows treats the two names as the same file.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents never mention GraphQL or MongoDB.
Sources: none (index search for "GraphQL MongoDB" returned no evidence)

## na-22
Answer: NOT DOCUMENTED. The documents never mention Kubernetes or PostgreSQL.
Sources: none (index search for "Kubernetes PostgreSQL" returned no evidence)

## na-23
Answer: NOT DOCUMENTED. The docs give no default value. They only describe the type ({integer}) and what happens at the threshold: outside cluster mode the connection is closed, and in cluster mode it is routed to another worker unless `dropMaxConnection` is set. Since v21.0.0, a value of `0` drops all connections; before that it was treated as `Infinity`.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The docs describe no built-in WebSocket server. They list a browser-compatible `WebSocket` implementation (added in v22.5.0), and the HTTP `'upgrade'` event example writes a 101 handshake by hand on the raw socket.
Sources: http.md:4229-4236, http.md:725-808

## na-25
Answer: NOT DOCUMENTED. The docs give no default request body size limit for `http.createServer`. Related defaults they do give are `maxHeaderSize` 16384 bytes and `maxRequestsPerSocket` 0 (no limit).
Sources: http.md:3517-3559, http.md:1882-1891