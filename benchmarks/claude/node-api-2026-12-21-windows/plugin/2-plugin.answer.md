I answered all 25 from the indexed docs. Six are not documented (na-21, na-22, na-23, na-24, na-25, and the scrypt-specific part of na-06), and the Buffer docs contradict themselves on one boundary in na-16.

## na-01
Answer: By default, an event can have up to 10 listeners. It is not a hard cap: you can keep adding listeners, but Node prints a "possible EventEmitter memory leak" trace warning to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, which wins over the default, or for all emitters with `events.defaultMaxListeners`. If that value is not a positive number, a `RangeError` is thrown. `--trace-warnings` shows the warning's stack trace.
Sources: events.md:1150-1195

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:402-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are cut down to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: 5000 ms by default (the `keepAliveTimeout` option of `http.createServer`). After the server finishes writing the last response, it waits that long for more incoming data, then destroys the socket.
Sources: http.md:3545-3552

## na-05
Answer: The default is 16 KiB (16384 bytes). You can set it with `--max-http-header-size`, or per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606; http.md:3553-3556; http.md:3757-3764

## na-06
Answer: The cost (`N`) must be a power of two greater than one, and the default is 16384. I read this rule under `crypto.scryptSync`. The `crypto.scrypt` section I read does not state it; that the async version uses the same rule is my inference. `N` is an alias for `cost`, and you may give only one of the two.
Sources: crypto.md:5242-5247; crypto.md:5172-5174

## na-07
Answer: Exit code 9, "Invalid Argument": an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: 65536 bytes (64 KiB) by default. Object mode differs: its default is 16 (objects).
Sources: stream.md:3464-3468; stream.md:3973-3976

## na-09
Answer: By default, the cluster module uses round-robin (`SCHED_RR`) on every OS except Windows. Windows leaves distribution to the OS (`SCHED_NONE`) until libuv can share IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` variable (`'rr'` or `'none'`). The setting is frozen once the first worker spawns or `.setupPrimary()` is called.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, so an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. A value that does not match the configured `type` also throws. With `strict: false`, it does not throw.
Sources: util.md:1509-1515; errors.md:2426-2427

## na-11
Answer: `'ax'`: like `'a'` (append, creating the file if missing), but it fails if the path exists. `'ax+'` does the same for reading plus appending. The exclusive flag may not work on network file systems.
Sources: fs.md:8286-8295; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200`. On Windows, only write permission can be changed, and owner, group and others are not told apart.
Sources: fs.md:2254-2258; fs.md:2294-2296

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API.
Sources: dns.md:592-615; dns.md:1293-1307

## na-14
Answer: 21. If you set the port to the scheme's default, `url.port` becomes `''`.
Sources: url.md:381-396

## na-15
Answer: `'iso-8859-2'`. This is listed under encodings supported with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: The pool is used when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). A later paragraph says "less than or equal to half", so the docs disagree on the exact boundary. `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc` never uses the pool.
Sources: buffer.md:826-838; buffer.md:1496-1505

## na-17
Answer: `--max-old-space-size` wins: if it is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. You cannot pass V8 options like `--max-old-space-size` in the Worker's `execArgv`.
Sources: worker_threads.md:1148-1152; worker_threads.md:1175-1182

## na-18
Answer: It creates a race condition, because another process may change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback takes only a boolean, unlike normal error-first callbacks.
Sources: fs.md:2711-2758

## na-19
Answer: By default, `os.availableParallelism() - 1` test files run at once. You can change this with `--test-concurrency`. Yes, it changes: if `--experimental-test-isolation` is `'none'`, that flag is ignored and concurrency is 1.
Sources: cli.md:2274-2286

## na-20
Answer: No. `basename` matches the suffix case-sensitively even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:69-109

## na-21
Answer: NOT DOCUMENTED. Searches for GraphQL and MongoDB found nothing in the documentation.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Kubernetes and PostgreSQL do not appear anywhere. The only "deploy" mentions are Corepack's offline `corepack pack` workflow and an HTTP timeout warning about servers without a reverse proxy.
Sources: corepack.md:90-100; http.md:1839-1849

## na-23
Answer: NOT DOCUMENTED. The docs give the type ({integer}) and what happens when the limit is reached, and say that since v21.0.0 a value of 0 drops all connections (it used to mean Infinity), but they give no default.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. Node has a browser-compatible `WebSocket` (client), added in v22.5.0. For servers, the docs only show the HTTP `'upgrade'` event with a hand-written 101 handshake echo example, not a full WebSocket server.
Sources: http.md:4229-4236; http.md:706-767

## na-25
Answer: NOT DOCUMENTED. No default body-size limit is given. The related limits are headers (`maxHeaderSize`, 16 KiB), `requestTimeout` (300000 ms for the whole request), `headersTimeout` and `maxRequestsPerSocket`.
Sources: http.md:3553-3556; http.md:1839-1849; http.md:1882-1891