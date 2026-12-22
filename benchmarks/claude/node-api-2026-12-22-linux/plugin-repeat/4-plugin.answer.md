Answers below are drawn only from the documentation folder. Questions na-21, na-22, na-23 and na-25 are not answered by the documents. For na-16, two lines of the docs disagree on whether a size of exactly half the pool uses the pool.

## na-01
Answer: By default you can register at most 10 listeners for any single event. It is not a hard limit: the emitter still accepts more listeners, but prints a trace warning to stderr saying a "possible EventEmitter memory leak" was detected. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. That second setting must be a positive number or a `RangeError` is thrown, and `setMaxListeners` takes precedence over it. The `--trace-warnings` flag shows the stack trace for the warning.
Sources: events.md:1150-1182, events.md:1194-1195

## na-02
Answer: The default `backlog` is 511 (not 512). The operating system decides the real queue length, for example through `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default `delay` is 1.
Sources: timers.md:234-248

## na-04
Answer: `keepAliveTimeout` defaults to 5000 ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:3548-3552, https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with `--max-http-header-size` or with the `maxHeaderSize` option. It did change: in v13.13.0 the default went up from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606, http.md:3757-3764, http.md:3553-3556

## na-06
Answer: `cost` (alias `N`; you may specify only one of the two) must be a power of two greater than one. The default is 16384.
Sources: crypto.md:5150-5160, crypto.md:5242-5247

## na-07
Answer: Exit code 9 (Invalid Argument). It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4363

## na-08
Answer: The default `highWaterMark` is 65536 (64 KiB). In object mode it is 16 (objects). You can change the defaults with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3464-3468, stream.md:3478-3481

## na-09
Answer: The default is round-robin (`SCHED_RR`) on every operating system except Windows. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. The other option, `SCHED_NONE`, leaves distribution to the operating system. You can set the policy with `cluster.schedulingPolicy` or with the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument that is not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1515, errors.md:2426-2429

## na-11
Answer: `'ax'`, which works like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag (`O_EXCL`) might not work on network file systems.
Sources: fs.md:8286-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200`.
Sources: fs.md:2254-2260

## na-13
Answer: `resolveCaa(hostname)` (`dnsPromises.resolveCaa`). It resolves CAA records into objects such as `{critical: 0, iodef: ...}` or `{critical: 128, issue: ...}`.
Sources: dns.md:1301-1307, dns.md:606-615

## na-14
Answer: Port 21.
Sources: url.md:388-398

## na-15
Answer: `'iso-8859-2'`. The table lists it under encodings supported by default with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: The default pool size (`Buffer.poolSize`) is 8192 bytes, and you can change it. `Buffer.allocUnsafe()` (also `Buffer.from(array/string)` and `Buffer.concat()`) uses the pool only for small sizes. One line says this applies when `size` is less than `Buffer.poolSize >>> 1`, which is half the pool rounded down. Another line says "less than or equal to half" `Buffer.poolSize`. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins. If that command-line flag is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Separately, V8 options such as `--max-old-space-size` are not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1175-1182

## na-18
Answer: It creates a race condition, because other processes can change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback is unusual because it receives only a boolean, with no `err` argument.
Sources: fs.md:2728-2749, fs.md:2754-2758

## na-19
Answer: For the test runner CLI (`--test-concurrency`), the default is `os.availableParallelism() - 1` files. If `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1. For the `run()` API, `concurrency` defaults to `false` (one file at a time), and `true` means `os.availableParallelism() - 1`. With `isolation: 'none'`, all test files run in the current process.
Sources: cli.md:2283-2286, test.md:1271-1297

## na-20
Answer: No. The suffix match is case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB at all.
Sources: none (searched the whole index)

## na-22
Answer: NOT DOCUMENTED. Kubernetes and PostgreSQL do not appear in the documents. The only deployment-related text is Corepack's offline workflow (`corepack pack` while preparing a deploy image).
Sources: corepack.md:92-100

## na-23
Answer: NOT DOCUMENTED. The docs give no default for this property. They do say that when the threshold is reached, connections are closed, or routed to another worker in cluster mode unless `dropMaxConnection` is set. Since v21.0.0, a value of `0` drops all connections (before that, `0` meant `Infinity`).
Sources: net.md:612-621, net.md:629-631, net.md:307-317

## na-24
Answer: NOT DOCUMENTED as a ready-made WebSocket server. Node has a browser-compatible `WebSocket` client global (added in v22.5.0). The http docs only show handling the `'upgrade'` event on an `http.createServer` server, where you write the `101` handshake headers to the socket yourself. HTTP/2 supports the extended `CONNECT` protocol (`enableConnectProtocol: true`), which can be used to bootstrap WebSockets.
Sources: http.md:4229-4236, http.md:716-767, http2.md:3731-3742

## na-25
Answer: NOT DOCUMENTED. The documents give no default limit on request body size. Related defaults that are documented: `maxHeaderSize` 16 KiB, `requestTimeout` 300000 ms, and `maxRequestsPerSocket` 0 (no limit).
Sources: http.md:3553-3556, http.md:1839-1849, http.md:1882-1891