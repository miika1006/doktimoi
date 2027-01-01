## na-01
Answer: The default is 10 listeners per event. Adding more than that makes Node print a "possible EventEmitter memory leak" trace warning to stderr. It is not a hard cap: the emitter still accepts the extra listeners. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, where `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, which must be a positive number or a `RangeError` is thrown. If both are set, `setMaxListeners(n)` takes precedence.
Sources: events.md:1018-1022, events.md:1156-1172

## na-02
Answer: The default `backlog` is 511 (not 512). The OS sets the real queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If `delay` is larger than `2147483647` or less than `1`, it is set to `1`. Non-integer delays are cut down to an integer. The default delay is `1`.
Sources: timers.md:234-243

## na-04
Answer: `server.keepAliveTimeout` defaults to `5000` ms (5 seconds). This is how long the server waits for more incoming data after it has finished writing the last response, before it destroys the socket. If new data arrives first, the regular `server.timeout` is reset. A value of `0` turns the keep-alive timeout off. Changing the value only affects new connections.
Sources: http.md:1913-1933, http.md:3548-3552, https.md:225-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with `--max-http-header-size`, or per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606, http.md:3749-3764, http.md:3553-3556

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is `16384`. It is an error when roughly `128 * N * r > maxmem`, and `maxmem` defaults to `32 * 1024 * 1024`.
Sources: crypto.md:5159-5167

## na-07
Answer: Exit code `9` (Invalid Argument). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default `highWaterMark` is `65536` (64 KiB). Object mode differs: its default is `16` (objects). You can read the defaults with `stream.getDefaultHighWaterMark(objectMode)` and change them with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3456-3481

## na-09
Answer: By default the cluster module uses round-robin (`cluster.SCHED_RR`). The primary process listens on the port, accepts new connections and hands them to workers in turn, with some built-in logic to avoid overloading a worker. It is not the same on every OS: Windows is the exception and leaves distribution to the operating system (`SCHED_NONE`). You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:98-115, cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, which throws an error on unknown arguments and on arguments that don't match the configured `type`. Set `strict: false` to stop this. With `strict: false`, `allowPositionals` also defaults to `true`.
Sources: util.md:1509-1515

## na-11
Answer: `'ax'` ("Like `'a'` but fails if the path exists"). `'ax+'` does the same for reading and appending.
Sources: fs.md:8286-8294

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa()`, which is the shorthand for the `'CAA'` record type ("CA authorization records").
Sources: dns.md:432-437

## na-14
Answer: 21.
Sources: url.md:388-393

## na-15
Answer: `'iso-8859-2'`.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe()` takes memory from the pre-allocated pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). `Buffer.from(array)`, `Buffer.from(string)` and `Buffer.concat()` follow the same rule. `Buffer.alloc()` never uses the pool. `Buffer.poolSize` defaults to `8192` bytes, and you can change it.
Sources: buffer.md:826-838, buffer.md:1496-1505

## na-17
Answer: `--max-old-space-size` wins: if it is set on the command line, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1175-1182

## na-18
Answer: It creates a race condition, because other processes may change the file's state between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist. The same advice applies to `fs.access()` and `fsPromises.access()`.
Sources: fs.md:2754-2758, fs.md:899-902

## na-19
Answer: The default is `os.availableParallelism() - 1` files at once. Yes, it changes: if `--experimental-test-isolation` is `'none'`, the `--test-concurrency` flag is ignored and concurrency is one. The default isolation mode is `'process'`.
Sources: cli.md:2283-2286, cli.md:1137-1141

## na-20
Answer: No. `basename` compares the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`. This holds even though Windows treats file names case-insensitively.
Sources: path.md:95-105

## na-21
Answer: NOT DOCUMENTED. Searches for GraphQL and MongoDB found nothing in the corpus.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Searches for Kubernetes and PostgreSQL found nothing in the corpus.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The `server.maxConnections` section gives no default value. It says that when the threshold is reached, Node closes the connection, or in cluster mode routes it to another worker unless `server.dropMaxConnection` is `true`. It also says that since v21.0.0 a value of `0` drops all incoming connections, where it used to mean `Infinity`.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The documents describe `WebSocket` only as a built-in browser-compatible client: stable since v22.4.0, and it can be turned off with `--no-experimental-websocket`. The closest server-side material is an `http` server `'upgrade'` event example that writes a raw 101 handshake and echoes the socket. That is not a full WebSocket server.
Sources: globals.md:1155-1168, http.md:716-743

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` options list has no body-size limit. It lists related defaults such as `maxHeaderSize` 16384, `requestTimeout` 300000 ms and `headersTimeout` 60000 ms.
Sources: http.md:3517-3577