## na-01
Answer: By default you can register up to 10 listeners for any single event. It is not a hard cap. If you add more, the emitter still accepts them, but it prints a "possible EventEmitter memory leak" trace warning to stderr (a `MaxListenersExceededWarning`). You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. If the value is not a positive number, a `RangeError` is thrown. `setMaxListeners(n)` takes precedence over the global default.
Sources: events.md:1150-1201

## na-02
Answer: The default backlog is 511 (not 512). The actual queue length is decided by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: The default `keepAliveTimeout` is 5000 ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:1913-1919; http.md:3548-3552

## na-05
Answer: The default limit is 16 KiB (16384 bytes). You can change it with `--max-http-header-size`, or for individual servers and client requests with the `maxHeaderSize` option. It did change: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606; http.md:3749-3764; http.md:3838-3841

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You can specify only one of `cost` or `N`. It is an error when 128 × N × r is greater than `maxmem` (approximately); `maxmem` defaults to 32 × 1024 × 1024.
Sources: crypto.md:5155-5170

## na-07
Answer: Exit code 9 (Invalid Argument). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). In object mode the default is 16 objects. You can change the defaults with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3456-3481

## na-09
Answer: The default policy is round-robin (`SCHED_RR`) on every OS except Windows. Windows will move to `SCHED_RR` once libuv can distribute IOCP handles efficiently. The other policy, `SCHED_NONE`, leaves distribution to the OS. You can also set the policy with the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). It is effectively fixed once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
Sources: cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an option that is not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false`, it does not throw.
Sources: util.md:1509-1512; errors.md:2418-2429

## na-11
Answer: `'ax'`, which works like `'a'` but fails if the path exists. `'ax+'` does the same with reading and appending. On POSIX, the exclusive flag also fails on a symlink even if its target does not exist, and it may not work on network file systems.
Sources: fs.md:8286-8300; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200`. On Windows, only the write permission can be changed, and there is no distinction between owner, group and others.
Sources: fs.md:2254-2257; fs.md:2294-2296

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve CAA records.
Sources: dns.md:592-615; dns.md:1293-1307

## na-14
Answer: Port 21.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'` (this is in the table of encodings supported with full ICU data).
Sources: util.md:1986-1993

## na-16
Answer: `Buffer.allocUnsafe()` uses the pool only when `size` is less than `Buffer.poolSize >>> 1`, i.e. half the pool size rounded down. The pool size (`Buffer.poolSize`) defaults to 8192 bytes. `Buffer.alloc()` never uses the pool. Note that the comparison section says "less than or equal to half" `Buffer.poolSize`, which differs slightly from the "less than" wording.
Sources: buffer.md:824-838; buffer.md:1496-1502

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1180-1182

## na-18
Answer: It creates a race condition, because other processes can change the file's state between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist. Also, `fs.exists()` is deprecated (use `fs.stat()` or `fs.access()`), and its callback does not follow the usual `err`-first pattern.
Sources: fs.md:2711-2784

## na-19
Answer: By default, the runner executes `os.availableParallelism() - 1` test files at a time (set with `--test-concurrency`). Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1. With isolation set to none, all test files run in the current process.
Sources: cli.md:2274-2286; test.md:1294-1297

## na-20
Answer: No. `basename` matches the suffix case-sensitively: `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`. Windows itself treats file names case-insensitively, but this function does not.
Sources: path.md:69-109

## na-21
Answer: NOT DOCUMENTED. The documentation does not mention GraphQL or MongoDB anywhere.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documentation does not mention Kubernetes or PostgreSQL anywhere.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs give its type (integer) and what happens at the threshold: outside cluster mode the connection is closed; in cluster mode it is routed to another worker by default. Since v21.0.0, setting it to 0 drops all incoming connections, where it previously meant Infinity. No default value is stated.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. The docs only describe `WebSocket` as "a browser-compatible implementation" (added v22.5.0) and note that `server.closeAllConnections()` does not destroy sockets upgraded to WebSocket. There is no guide to building a WebSocket server.
Sources: http.md:4229-4245; http.md:1702-1712

## na-25
Answer: NOT DOCUMENTED. The docs give header-related limits (`maxHeaderSize` 16 KiB, `maxHeadersCount` 2000) and `maxRequestsPerSocket` (default 0, meaning no limit), but no default limit on request body size.
Sources: http.md:3749-3764; http.md:1070-1074; http.md:1876-1891