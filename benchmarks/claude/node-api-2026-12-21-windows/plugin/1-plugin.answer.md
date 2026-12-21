## na-01
Answer: By default an EventEmitter prints a warning once more than 10 listeners are added for one event. This is a warning that helps find memory leaks, not a hard cap. You can change the limit per emitter with `emitter.setMaxListeners(n)`, and `Infinity` or `0` means unlimited.
Sources: events.md:1015-1024

## na-02
Answer: The `backlog` default is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:409-426

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: The default `keepAliveTimeout` is 5000 ms (5 seconds) of inactivity after the last response is written, after which the socket is destroyed. New incoming data resets the regular `server.timeout`. A value of `0` disables the keep-alive timeout. A change only affects new connections.
Sources: http.md:1919-1933, http.md:3548-3552

## na-05
Answer: The default is 16 KiB (16384 bytes). You can configure it with `--max-http-header-size` or override it with the `maxHeaderSize` option per server or request. Yes, it changed: in v13.13.0 the default was raised from 8 KiB to 16 KiB.
Sources: http.md:3749-3764, http.md:3553-3556, cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You may specify only one of `cost` and `N`.
Sources: crypto.md:5242-5247 (same text for `crypto.scrypt` at crypto.md:5159-5160)

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default highWaterMark is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects.
Sources: stream.md:3464-3468, stream.md:3973-3978

## na-09
Answer: The default is round-robin (`SCHED_RR`) on all operating systems except Windows, where `SCHED_NONE` leaves distribution to the OS. You can change it with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` env var (`'rr'` or `'none'`). The setting is effectively frozen once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Set `strict: false` to avoid the error.
Sources: util.md:1509-1512, errors.md:2426-2427

## na-11
Answer: Flag `'ax'` works like `'a'` but fails if the path exists. `'ax+'` does the same for read and append. The exclusive flag may not work with network file systems.
Sources: fs.md:8286-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200`. On Windows only the write permission can be changed, and Windows does not distinguish owner, group and others.
Sources: fs.md:2254-2257, fs.md:2294-2296

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)`. Both return objects such as `{critical: 0, iodef: ...}` or `{critical: 128, issue: ...}`.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: Port 21. Setting the port to the scheme's default makes `port` an empty string.
Sources: url.md:381-398

## na-15
Answer: `'iso-8859-2'`. This is listed under the encodings supported by default with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: The pool is used only when `size` is less than `Buffer.poolSize >>> 1`, which is half the pool size, rounded down. Another passage says "less than or equal to half", so the documents disagree slightly. `Buffer.poolSize` defaults to 8192 bytes and can be modified. `Buffer.alloc` never uses the pool.
Sources: buffer.md:826-838, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins: if it is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Also, V8 options like `--max-old-space-size` are not supported in a Worker's `execArgv`.
Sources: worker_threads.md:1180-1182, worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because another process may change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback gets only a boolean, which differs from other Node.js callbacks.
Sources: fs.md:2728, fs.md:2745-2758

## na-19
Answer: From the CLI, concurrency defaults to `os.availableParallelism() - 1` test files. If `--experimental-test-isolation` is set to `'none'`, `--test-concurrency` is ignored and concurrency is 1. For the `run()` API, `concurrency` defaults to `false`, which runs one file at a time.
Sources: cli.md:2283-2286, test.md:1271-1280

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB.
Sources: none (searched all indexed docs, no matches)

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL.
Sources: none (searched all indexed docs, no matches)

## na-23
Answer: NOT DOCUMENTED. The docs give only the type {integer} and what happens at the threshold: the connection is closed, or in cluster mode routed to another worker. Since v21.0.0, setting it to `0` drops all incoming connections; before that, `0` was treated as `Infinity`.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. The docs list only a browser-compatible `WebSocket` client in `node:http`. They also show handling an HTTP `'upgrade'` event with a raw socket (an echo example), and HTTP/2 extended CONNECT (`enableConnectProtocol`) for protocols such as WebSockets. They give no built-in WebSocket server API.
Sources: http.md:4229-4236, http.md:725-767, http2.md:3731-3763

## na-25
Answer: NOT DOCUMENTED. The docs give a header limit (`maxHeaderSize`, 16 KiB) and `maxRequestsPerSocket` (default 0, no limit), but no default limit on request body size.
Sources: http.md:3553-3556, http.md:1882-1891