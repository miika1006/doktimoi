## na-01
Answer: By default an `EventEmitter` prints a warning once more than 10 listeners are added for a single event (`events.defaultMaxListeners`). This is not a hard cap. Node still adds the extra listeners, but writes a "possible EventEmitter memory leak" trace warning to stderr. You can change the limit for one instance with `emitter.setMaxListeners(n)`, where `Infinity` or `0` means unlimited. You can change it for all instances with `events.defaultMaxListeners`, which throws a `RangeError` if the value is not a positive number. `setMaxListeners` takes precedence over `defaultMaxListeners`.
Sources: events.md:1015-1024, events.md:1150-1189

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If the delay is larger than `2147483647` or less than `1`, it is set to `1`. Non-integer delays are truncated to an integer. The default delay is `1`.
Sources: timers.md:234-248

## na-04
Answer: The default `keepAliveTimeout` is `5000` ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:3548-3552, https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with `--max-http-header-size`, or per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default rose from 8 KiB to 16 KiB.
Sources: http.md:3757-3764, http.md:3553-3559, cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is `16384`. You may give only one of `cost` and `N`.
Sources: crypto.md:5159-5165, crypto.md:5242-5247

## na-07
Answer: Exit code `9` (Invalid Argument). It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4363

## na-08
Answer: The default `highWaterMark` is `65536` (64 KiB). Object mode differs: its default is `16` (objects). `stream.getDefaultHighWaterMark(objectMode)` returns these defaults.
Sources: stream.md:3464-3468, stream.md:3973-3978

## na-09
Answer: The default is round-robin (`cluster.SCHED_RR`) on every OS except Windows. On Windows the OS distributes connections (`SCHED_NONE`). The policy can be set with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). It is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1515, errors.md:2426-2429

## na-11
Answer: `'ax'`: like `'a'` (append), but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag `x` (`O_EXCL`) may not work on network file systems.
Sources: fs.md:8286-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2254-2260

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve CAA records.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: Port 21. When the port is an empty string, the scheme decides it, and for `"ftp"` that is 21.
Sources: url.md:388-405

## na-15
Answer: `'latin2'` is an alias of `'iso-8859-2'`. It is listed under the encodings supported by default with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `allocUnsafe` uses the pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). `Buffer.poolSize` defaults to `8192` bytes, and you can change it.
Sources: buffer.md:826-830, buffer.md:1502-1505

## na-17
Answer: The `--max-old-space-size` command-line argument wins. It overrides `resourceLimits.maxOldGenerationSizeMb`. Separately, V8 options such as `--max-old-space-size` are not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1180-1189, worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because another process can change the file between the two calls. Open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback has an unusual signature: a single boolean, with no `err` argument.
Sources: fs.md:2728, fs.md:2745-2758

## na-19
Answer: With the CLI, concurrency defaults to `os.availableParallelism() - 1` test files, set by `--test-concurrency`. Yes, isolation changes this: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is one. For the programmatic `run()`, `concurrency` defaults to `false` (one file at a time). `true` means `os.availableParallelism() - 1`.
Sources: cli.md:2283-2286, test.md:1271-1280

## na-20
Answer: No. `basename` compares the suffix case-sensitively, even on Windows. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-104

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB anywhere.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Kubernetes and PostgreSQL do not appear in the documents. The only deployment-related text is about preparing a deploy image offline with Corepack (`corepack pack`) and about HTTP server timeouts when there is no reverse proxy.
Sources: corepack.md:92-100, http.md:1839-1849

## na-23
Answer: NOT DOCUMENTED. The `server.maxConnections` section gives only the type `{integer}`, not a default. It describes what happens at the threshold (close the connection, or in cluster mode route it to another worker). Since v21.0.0 a value of `0` drops all connections; before that, `0` was interpreted as `Infinity`.
Sources: net.md:612-621

## na-24
Answer: NOT DOCUMENTED. The documents show only a raw handshake in the HTTP `'upgrade'` event example (writing `101 Web Socket Protocol Handshake` and piping the socket back to itself), and the HTTP/2 extended CONNECT protocol (`enableConnectProtocol`). The built-in `WebSocket` they mention is a browser-compatible client (added in v22.5.0), not a server.
Sources: http.md:725-767, http.md:4229-4236, http2.md:3731-3763

## na-25
Answer: NOT DOCUMENTED. The documents give no default limit on request body size. Related limits they do give: `maxHeaderSize` is 16 KiB, `server.requestTimeout` is 300000 ms, and `maxRequestsPerSocket` is 0 (no limit).
Sources: http.md:3553-3559, http.md:1839-1849, http.md:1882-1891