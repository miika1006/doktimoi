## na-01
Answer: The default is 10 listeners for any single event. It is not a hard limit. Node still lets you add more listeners, but it prints a "possible EventEmitter memory leak" warning (`MaxListenersExceededWarning`) to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, where `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, which throws a `RangeError` if the value is not a positive number.
Sources: events.md:1150-1172, events.md:1009-1024, events.md:1194-1201

## na-02
Answer: The `backlog` defaults to 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:416-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket. If new data arrives first, the regular inactivity timeout (`server.timeout`) is reset. Setting it to 0 disables it.
Sources: http.md:1913-1925, http.md:3546-3555, https.md:225-233, http.md:1601-1603

## na-05
Answer: The default is 16 KiB. It changed in v13.13.0, when it was raised from 8 KiB to 16 KiB. You can change it with the `--max-http-header-size` option, or per server or request with the `maxHeaderSize` option. The value is readable as `http.maxHeaderSize`.
Sources: cli.md:1594-1606, http.md:3749-3764, http.md:3546-3555

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You may give only one of `cost` and `N`.
Sources: crypto.md:5155-5164, crypto.md:5239-5248

## na-07
Answer: Exit code 9, **Invalid Argument**. It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4348-4356

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects. You can read or change these defaults with `stream.getDefaultHighWaterMark()` and `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3456-3481, stream.md:3973-3981, stream.md:3597-3605

## na-09
Answer: By default it uses round-robin. The primary process accepts connections and hands them to the workers in turn, with some built-in logic to avoid overloading a worker. This (`SCHED_RR`) is the default on every OS except Windows. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. The other policy, `SCHED_NONE`, leaves distribution to the operating system. `cluster.schedulingPolicy` is effectively frozen once the first worker is spawned or `.setupPrimary()` is called.
Sources: cluster.md:90-105, cluster.md:879-892

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and it then throws `ERR_PARSE_ARGS_UNKNOWN_OPTION` for any argument not configured in `options`. With `strict: false` it does not throw. Positionals are allowed by default only when `strict` is `false`.
Sources: util.md:1509-1516, errors.md:2418-2429

## na-11
Answer: `'ax'` is like `'a'` (append) but fails if the path exists. `'ax+'` is the same for reading and appending.
Sources: fs.md:8281-8300

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200`. On Windows, only `S_IRUSR` and `S_IWUSR` are available.
Sources: fs.md:2254-2262, fs.md:7949-7960

## na-13
Answer: `dns.resolveCaa(hostname, callback)` returns the CAA records. The promise version is `dnsPromises.resolveCaa(hostname)`. The same records are available with `dns.resolve(hostname, 'CAA')`.
Sources: dns.md:592-615, dns.md:1293-1307, dns.md:432-437

## na-14
Answer: Port 21.
Sources: url.md:391-398

## na-15
Answer: `'iso-8859-2'`. Encoding support depends on the build configuration; this table is for builds with full ICU data.
Sources: util.md:1977-1991

## na-16
Answer: `Buffer.allocUnsafe()` slices memory from the pre-allocated pool only when `size` is less than `Buffer.poolSize >>> 1`, which is 4 KiB with the default pool size. Another passage says "less than or equal to half" `Buffer.poolSize`, so the two passages differ at the exact boundary. `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.allocUnsafeSlow()` never uses the pool.
Sources: buffer.md:826-830, buffer.md:867-872, buffer.md:1496-1505, buffer.md:5477-5483

## na-17
Answer: `--max-old-space-size` wins. If that command-line option is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1177-1184

## na-18
Answer: It creates a race condition, because other processes may change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it does not exist.
Sources: fs.md:2754-2770

## na-19
Answer: By default, `os.availableParallelism() - 1` test files run at once (set with `--test-concurrency`). Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1. The default isolation mode is `'process'`.
Sources: cli.md:2274-2286, cli.md:1129-1141

## na-20
Answer: No. `basename` compares the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:91-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB at all.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL at all.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs describe `server.maxConnections` as an integer and say what happens at the threshold: outside cluster mode the connection is closed, and in cluster mode it goes to another worker unless `dropMaxConnection` is set. Since v21.0.0 a value of 0 drops all connections. No default value is given.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. The docs only describe `WebSocket` as a browser-compatible implementation, available as a global (stable since v22.4.0, can be disabled with `--no-experimental-websocket`) and in http (added in v22.5.0). They say nothing about creating a WebSocket server.
Sources: globals.md:1150-1168, http.md:4229-4236

## na-25
Answer: NOT DOCUMENTED. No default maximum request body size is given for `http.createServer`. The related limits it documents are on headers: `maxHeaderSize` (default 16 KiB) and `server.maxHeadersCount` (default 2000).
Sources: http.md:3546-3555, http.md:1818-1826, http.md:3749-3764