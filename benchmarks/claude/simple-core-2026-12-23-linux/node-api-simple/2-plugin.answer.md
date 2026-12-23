## na-01
Answer: By default you can register up to 10 listeners for any single event. That is not a hard cap. Node still lets you add more listeners, but it prints a "possible EventEmitter memory leak" warning (`MaxListenersExceededWarning`) to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. A value that is not a positive number throws a `RangeError`.
Sources: events.md:1150-1172, events.md:1194-1201, process.md:678-686

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:416-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Delays that are not whole numbers are truncated to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: `keepAliveTimeout` defaults to 5000 ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:3546-3555, https.md:225-233

## na-05
Answer: The default is 16 KiB. You can change it with `--max-http-header-size` or override it per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764, cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`, but you may only pass one of the two) must be a power of two greater than one. The default is 16384.
Sources: crypto.md:5155-5164, crypto.md:5239-5248

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4348-4356

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16, and in object mode the value counts objects, not bytes. You can change the defaults with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3456-3481, stream.md:342-354

## na-09
Answer: By default it uses round-robin (`SCHED_RR`): the primary process accepts connections and hands them out to the workers in turn. It is not the same on every OS. Round-robin is the default everywhere except Windows. The other policy, `SCHED_NONE`, leaves distribution to the operating system. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles without a large performance cost. The policy is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:879-892, cluster.md:90-105

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and then an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1495-1512, errors.md:2418-2429

## na-11
Answer: `'ax'` works like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading and appending.
Sources: fs.md:8281-8300

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200`.
Sources: fs.md:2254-2262

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` for promises. Both resolve CAA records.
Sources: dns.md:611-615, dns.md:1293-1307

## na-14
Answer: Port 21.
Sources: url.md:388-399

## na-15
Answer: `'iso-8859-2'`. This is listed among the encodings supported by default with full ICU data; which encodings are available depends on how Node was built.
Sources: util.md:1977-1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the pool only for small sizes, around half of `Buffer.poolSize` (`Buffer.poolSize >>> 1`). The docs disagree on whether exactly half counts: one passage says "less than" and two say "less than or equal to" half. `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc()` and `Buffer.allocUnsafeSlow()` never use the pool.
Sources: buffer.md:826-838, buffer.md:1496-1505, buffer.md:5477-5483

## na-17
Answer: `--max-old-space-size` wins. If it is set on the command line, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1177-1184

## na-18
Answer: It creates a race condition, because another process may change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist (for example, `EEXIST` when opening with `'wx'`).
Sources: fs.md:2754-2816

## na-19
Answer: By default the test runner runs `os.availableParallelism() - 1` test files at once (set with `--test-concurrency`). Yes, that changes: if `--experimental-test-isolation` is `'none'`, the concurrency flag is ignored and concurrency is 1. The default isolation mode is `'process'`.
Sources: cli.md:2274-2286, cli.md:1129-1141

## na-20
Answer: No. `basename` compares the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`, even though Windows treats both names as the same file.
Sources: path.md:91-109

## na-21
Answer: NOT DOCUMENTED. The terms GraphQL and MongoDB do not appear anywhere in the documentation.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Kubernetes and PostgreSQL do not appear anywhere in the documentation.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs list `server.maxConnections` only as an integer with no default. They say that when the count reaches the limit, Node closes new connections (or, in cluster mode, routes them to another worker unless `dropMaxConnection` is true). Since v21.0.0, a value of `0` drops all connections; before that, `0` meant Infinity.
Sources: net.md:601-631, net.md:299-309

## na-24
Answer: NOT DOCUMENTED. The docs only mention a global browser-compatible `WebSocket` implementation (added v22.5.0) and say nothing about creating a WebSocket server.
Sources: http.md:4229-4236

## na-25
Answer: NOT DOCUMENTED. The docs give no default limit on request body size. The related limits they do give are the header size limit (16 KiB) and `maxHeadersCount` (2000), and they say a `Content-Length` header limits a response body.
Sources: http.md:3749-3764, http.md:1818-1826, http.md:426-435