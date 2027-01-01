## na-01
Answer: The default is 10 listeners per event. It is not a hard cap. Node still lets you add more listeners, but it prints a "possible EventEmitter memory leak" trace warning to stderr. The warning's `name` is `MaxListenersExceededWarning`, and it carries `emitter`, `type` and `count` properties. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, where `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, which must be a positive number or a `RangeError` is thrown. `setMaxListeners` takes precedence over the global default.
Sources: events.md:1156-1201; events.md:1009-1024

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the real queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:402-424

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: The default `server.keepAliveTimeout` is 5000 ms (5 seconds). A value of 0 turns the keep-alive timeout off. Changing it only affects new connections.
Sources: http.md:1919-1933; http.md:3517-3577

## na-05
Answer: The default is 16 KiB (16384 bytes). You can configure it with `--max-http-header-size` or the per-server or per-request `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3765; cli.md:1594-1606; http.md:3517-3577

## na-06
Answer: `cost` (alias `N`, and you may give only one of the two) must be a power of two greater than one. The default is 16384. It is also an error when roughly `128 * N * r > maxmem`; `maxmem` defaults to 32 MiB.
Sources: crypto.md:5155-5170

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects. You can change the defaults with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3464-3481; stream.md:3973-3977

## na-09
Answer: By default it uses round-robin (`SCHED_RR`). The primary process accepts connections and hands them to workers in turn. It is not the same on every OS: Windows is the exception. The alternative, `SCHED_NONE`, leaves distribution to the operating system. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`).
Sources: cluster.md:885-896; cluster.md:90-105

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1512; errors.md:2426-2429

## na-11
Answer: `'ax'` works like `'a'` but fails if the path exists. `'ax+'` does the same for read-and-append. The exclusive flag may not work on network file systems.
Sources: fs.md:8283-8297; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200`.
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve CAA records.
Sources: dns.md:606-615; dns.md:1301-1307

## na-14
Answer: Port 21.
Sources: url.md:381-401

## na-15
Answer: `latin2` is an alias for `'iso-8859-2'`. This table covers encodings supported by default with full ICU data, and the supported set varies with the build configuration.
Sources: util.md:1979-1991

## na-16
Answer: The pool is used only for small allocations. `Buffer.allocUnsafe` section: when `size` is less than `Buffer.poolSize >>> 1`, which is half the pool (4 KiB with the default pool). Another section says "less than or equal to half" instead, so the two pages disagree at exactly half. The default `Buffer.poolSize` is 8192 bytes.
Sources: buffer.md:826-830; buffer.md:867-872; buffer.md:5477-5483; buffer.md:1502

## na-17
Answer: `--max-old-space-size` wins. If it is set, it overrides `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1175-1185

## na-18
Answer: It creates a race condition, because other processes can change the file between the check and the open. Open, read or write the file directly and handle the error if it does not exist. `fs.exists()` is also deprecated.
Sources: fs.md:2728; fs.md:2754-2760

## na-19
Answer: The default is `os.availableParallelism() - 1` test files at once. Yes, it changes: if isolation is `'none'`, `--test-concurrency` is ignored and concurrency is one.
Sources: cli.md:2283-2286

## na-20
Answer: No. The suffix is matched case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. GraphQL and MongoDB are not mentioned anywhere in the documentation.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Kubernetes and PostgreSQL are not mentioned anywhere in the documentation.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs give no default value, only the type {integer}. When the limit is reached, Node closes new connections, or in cluster mode routes them to another worker unless `dropMaxConnection` is set. Since v21.0.0, a value of `0` drops all incoming connections; before that it meant `Infinity`.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. The docs list only a browser-compatible `WebSocket` (added in v22.5.0), not a built-in WebSocket server. The `'upgrade'` event example writes a raw 101 handshake on an `http` server but does not build a full WebSocket server.
Sources: http.md:4229-4237; http.md:725-740

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` options list no body size limit. They do give related defaults, such as `maxHeaderSize` 16384, `requestTimeout` 300000 ms and `headersTimeout` 60000 ms.
Sources: http.md:3517-3577