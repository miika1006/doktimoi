## na-01
Answer: The default is 10 listeners per event. It is not a hard cap: Node still adds more listeners but prints a trace warning to stderr about a "possible EventEmitter memory leak". The warning's name is `MaxListenersExceededWarning`, and it has `emitter`, `type` and `count` properties. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. `setMaxListeners` takes precedence over the global default. Setting the default to anything other than a positive number throws a `RangeError`.
Sources: events.md:1150-1201; process.md:685-687

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: 5000 ms (5 seconds) by default (`keepAliveTimeout`). This is how long the server waits for more data after it finishes writing the last response before it destroys the socket.
Sources: http.md:3548-3552; https.md:231-233

## na-05
Answer: 16 KiB (16384 bytes). You can change it with `--max-http-header-size` or the per-server/per-request `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606; http.md:3749-3764; http.md:3553-3556

## na-06
Answer: `cost` (alias `N`; you may specify only one of them) must be a power of two greater than one. The default is 16384.
Sources: crypto.md:5242-5247; crypto.md:5159-5160

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4363

## na-08
Answer: The default is 65536 bytes (64 KiB). Object mode differs: its default is 16 (objects). You can change the defaults with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3464-3481

## na-09
Answer: By default it uses round-robin (`SCHED_RR`): the primary process accepts connections and spreads them across the workers. It is not the same everywhere: round-robin is the default on every OS except Windows, which leaves distribution to the OS (`SCHED_NONE`). You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). It is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:98-105; cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false`, no error is thrown.
Sources: util.md:1509-1512; errors.md:2426-2429

## na-11
Answer: `'ax'`, which works like `'a'` but fails if the path exists. `'ax+'` does the same for reading plus appending. The exclusive `'x'` flag (O_EXCL) may not work on network file systems.
Sources: fs.md:8286-8294; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200`.
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It resolves CAA records.
Sources: dns.md:611-615; dns.md:1301-1307

## na-14
Answer: Port 21.
Sources: url.md:388-399

## na-15
Answer: `'iso-8859-2'`. This mapping is listed under encodings supported by default with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the pre-allocated internal pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). One passage instead says "less than or equal to half". The pool size is `Buffer.poolSize`, but the passages I read do not give its default value.
Sources: buffer.md:826-838

## na-17
Answer: `--max-old-space-size` wins. If it is set, it overrides `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1180-1182

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated; use `fs.stat()` or `fs.access()`.
Sources: fs.md:2728; fs.md:2754-2758

## na-19
Answer: By default, `os.availableParallelism() - 1` test files run concurrently. Yes, it changes: if `--experimental-test-isolation` is `'none'`, `--test-concurrency` is ignored and concurrency is 1.
Sources: cli.md:2283-2286

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. Neither GraphQL nor MongoDB appears anywhere in the documents.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Neither Kubernetes nor PostgreSQL appears anywhere in the documents.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The documents say it is an integer; when the threshold is reached, Node closes connections (or in cluster mode routes them to another worker unless `dropMaxConnection` is true). Since v21.0.0, setting it to 0 drops all connections (previously 0 meant Infinity). No default value is given.
Sources: net.md:601-621; net.md:623-631

## na-24
Answer: NOT DOCUMENTED. The documents cover only a browser-compatible `WebSocket` client (added v22.5.0) and an example that answers the HTTP `'upgrade'` event by writing a 101 handshake to the socket; there is no built-in WebSocket server API.
Sources: http.md:4229-4237; http.md:725-767

## na-25
Answer: NOT DOCUMENTED. The documents give a default limit for header size only (16 KiB via `maxHeaderSize`), not for request body size.
Sources: http.md:3517-3559; http.md:3749-3764