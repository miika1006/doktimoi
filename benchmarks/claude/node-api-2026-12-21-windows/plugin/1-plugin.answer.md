## na-01
Answer: The default is 10 listeners per event on a single emitter. It is not a hard cap. Node still lets you add more listeners, but it prints a warning to stderr about a "possible EventEmitter memory leak". You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. If that value is not a positive number, Node throws a `RangeError`. `setMaxListeners` takes precedence over the default. `--trace-warnings` shows the stack trace for the warning.
Sources: events.md:1150-1182, events.md:1194-1195

## na-02
Answer: The default backlog is 511 (not 512). The OS sets the actual queue length through settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, Node sets it to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: 5000 ms (5 seconds) by default (`keepAliveTimeout`). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:3548-3552, https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with `--max-http-header-size`, or with the `maxHeaderSize` option per server or per request. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764, http.md:3553-3556, cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`; you may give only one of the two) must be a power of two greater than one. The default is 16384.
Sources: crypto.md:5158-5162, crypto.md:5242-5247

## na-07
Answer: Exit code 9 (Invalid Argument). It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default is 65536 bytes (64 KiB). Object mode is different: the default there is 16 objects.
Sources: stream.md:3464-3468, stream.md:3973-3977

## na-09
Answer: The default is round-robin (`SCHED_RR`): the primary process accepts connections and spreads them across the workers. This is not the same on every OS. Round-robin is the default everywhere except Windows. Windows will switch to it once libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or with the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`).
Sources: cluster.md:98-105, cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1515, errors.md:2426-2427

## na-11
Answer: `'ax'`, which works like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending.
Sources: fs.md:8286-8294

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200`.
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: Port 21.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'`. This appears in the table of encodings supported by default with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: The pool is used only for small allocations, and the two passages word the boundary slightly differently. One says the pool is used only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). The other says "less than or equal to half" of `Buffer.poolSize`. The pool is 8192 bytes by default, and you can change the value. `Buffer.alloc` never uses the pool.
Sources: buffer.md:827-838, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins: when it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`. You also cannot pass V8 options such as `--max-old-space-size` in the Worker's `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1180-1182

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open. Open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback has an unusual shape: one boolean and no error argument.
Sources: fs.md:2728, fs.md:2745-2758

## na-19
Answer: The CLI runs `os.availableParallelism() - 1` test files at once by default. If isolation is `'none'`, the `--test-concurrency` flag is ignored and concurrency is one. For the `run()` API, `concurrency` defaults to `false`, which means one file at a time.
Sources: cli.md:2283-2286, test.md:1271-1297

## na-20
Answer: No. `basename` compares the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB anywhere.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL. The only deployment-related text is about preparing offline deploy images with `corepack pack`.
Sources: corepack.md:92-100

## na-23
Answer: NOT DOCUMENTED. The documents describe what happens at the `server.maxConnections` threshold (the connection is closed, or in cluster mode routed to another worker unless `dropMaxConnection` is `true`), but give no default value.
Sources: net.md:612-631

## na-24
Answer: NOT DOCUMENTED. There is no built-in WebSocket server API. The documents only show handling the HTTP `'upgrade'` event by hand (writing the 101 handshake to the socket) and mention a browser-compatible `WebSocket` client.
Sources: http.md:712-767, http.md:4229-4236

## na-25
Answer: NOT DOCUMENTED. The documents give no default maximum request body size. They do document header limits (16 KiB), `requestTimeout` (300000 ms) and `maxRequestsPerSocket` (0, no limit).
Sources: http.md:3553-3556, http.md:1839-1849, http.md:1882-1891