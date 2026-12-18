## na-01
Answer: By default an EventEmitter prints a warning once more than 10 listeners are added for one event. It is not a hard cap. Node still adds the extra listeners and writes a "possible EventEmitter memory leak" trace warning to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, where `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, which must be a positive number or a `RangeError` is thrown. `setMaxListeners` takes precedence over `defaultMaxListeners`.
Sources: events.md:1015-1024, events.md:1150-1195

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: `keepAliveTimeout` defaults to 5000 ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:3548-3552, https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with `--max-http-header-size` or the per-server/per-request `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3757-3764, http.md:3553-3559, cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`; you may specify only one of the two) must be a power of two greater than one. The default is 16384.
Sources: crypto.md:5242-5247, crypto.md:5159-5160

## na-07
Answer: Exit code 9 (Invalid Argument). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4363

## na-08
Answer: The default is 65536 bytes (64 KiB). Object mode streams differ: their default is 16 objects.
Sources: stream.md:3464-3468, stream.md:3973-3978

## na-09
Answer: The default is round-robin (`cluster.SCHED_RR`) on every OS except Windows. The alternative is `SCHED_NONE`, which leaves distribution to the OS. Windows will switch to SCHED_RR once libuv can distribute IOCP handles without a large performance hit. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1515, errors.md:2426-2429

## na-11
Answer: `'ax'` works like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag may not work on network file systems.
Sources: fs.md:8286-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: 21.
Sources: url.md:388-405

## na-15
Answer: `'iso-8859-2'`. This is listed in the table of encodings supported by default with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). `Buffer.alloc` never uses the pool. `Buffer.poolSize` defaults to 8192 bytes, and you can change it.
Sources: buffer.md:826-838, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins. If it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`. Passing V8 options such as `--max-old-space-size` through the Worker's `execArgv` is not supported.
Sources: worker_threads.md:1148-1152, worker_threads.md:1180-1189

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback has a non-standard signature.
Sources: fs.md:2728, fs.md:2745-2758

## na-19
Answer: By default it runs `os.availableParallelism() - 1` files at once. Yes, it changes: if `--experimental-test-isolation` is `'none'`, the `--test-concurrency` flag is ignored and concurrency is 1.
Sources: cli.md:2283-2286

## na-20
Answer: No. The suffix is matched case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB anywhere.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL anywhere.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The documents give no default value. They say only that when connections reach the threshold, Node closes the connection (or routes it to another worker in cluster mode), and that since v21.0.0 setting it to `0` drops all incoming connections instead of meaning `Infinity`.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. The documents describe a browser-compatible `WebSocket` client (added in v22.5.0) and an `http` `'upgrade'` example that answers with a 101 handshake and echoes the raw socket, but they do not describe a built-in WebSocket server.
Sources: http.md:4229-4236, http.md:725-767

## na-25
Answer: NOT DOCUMENTED. The documents give no default request body size limit for `http.createServer`; the only limit they describe is on header size (`maxHeaderSize`, 16 KiB).
Sources: http.md:3517-3559, http.md:3757-3764