## na-01
Answer: By default, Node allows 10 listeners for any single event. It is not a hard cap. If you add more, Node still accepts them, but it prints a trace warning to stderr about a "possible EventEmitter memory leak". The warning is named `MaxListenersExceededWarning`. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`, which must be a positive number or a `RangeError` is thrown. `setMaxListeners(n)` takes precedence over `defaultMaxListeners`.
Sources: events.md:1150-1182, events.md:1197-1201

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:402-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: 5000 ms (5 seconds). This is `server.keepAliveTimeout`, the time the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:1913-1919, http.md:3545-3552

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with the `--max-http-header-size` CLI option, or override it per server or client request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764, cli.md:1594-1606, http.md:3838-3841

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You can specify only one of `cost` and `N`. It is an error when roughly `128 * N * r > maxmem`, where `maxmem` defaults to 32 MiB.
Sources: crypto.md:5155-5168

## na-07
Answer: Exit code 9, Invalid Argument. It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default highWaterMark is 65536 bytes (64 KiB). In object mode it is 16 objects. You can change these defaults with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3456-3481

## na-09
Answer: By default it uses round-robin (`SCHED_RR`) on every OS except Windows. On Windows the operating system distributes connections (`SCHED_NONE`). Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Strict mode also throws when an argument does not match the `type` configured in `options`. With `strict: false`, it does not throw.
Sources: util.md:1509-1512, errors.md:2418-2429

## na-11
Answer: `'ax'`: like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading and appending.
Sources: fs.md:8281-8295

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner). On Windows only the write permission can be changed, and owner, group and others are not distinguished.
Sources: fs.md:2254-2257, fs.md:2294-2296

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve `CAA` records for the hostname.
Sources: dns.md:592-615, dns.md:1293-1307

## na-14
Answer: 21. If you set the port to the scheme's default, `url.port` becomes an empty string.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'`. It is listed among the encodings supported by default with full ICU data, and other build configurations may support different encodings.
Sources: util.md:1979-1993

## na-16
Answer: The pool is used only when `size` is less than `Buffer.poolSize >>> 1`, which is half the pool size rounded down. `Buffer.poolSize` defaults to 8192 bytes. The same pool is also used by `Buffer.from(array)`, `Buffer.from(string)` and `Buffer.concat()`. `Buffer.alloc()` never uses the pool. The `Buffer.alloc` comparison passage says "less than or equal to half", which differs slightly from the "less than" rule.
Sources: buffer.md:824-838, buffer.md:1496-1502

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options such as `--max-old-space-size` are not supported in the Worker's own `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1180-1182

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists()` is also deprecated; use `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2711-2728, fs.md:2754-2758

## na-19
Answer: By default it runs `os.availableParallelism() - 1` test files at once. If `--experimental-test-isolation` is set to `'none'`, `--test-concurrency` is ignored and concurrency is one, with all files running in the current process. Isolation defaults to `'process'`.
Sources: cli.md:2274-2286, test.md:1294-1297

## na-20
Answer: No. `basename` treats the suffix as case-sensitive even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:69-109

## na-21
Answer: NOT DOCUMENTED. Neither GraphQL nor MongoDB appears anywhere in the documents.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Neither Kubernetes nor PostgreSQL appears anywhere in the documents.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs describe what happens when the `maxConnections` threshold is reached: outside cluster mode the connection is closed, and in cluster mode it is routed to another worker unless `dropMaxConnection` is set. They also say that since v21.0.0 a value of `0` drops all connections, where it used to mean Infinity. No default value is given.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The documents only mention a global `WebSocket`, a browser-compatible implementation added in v22.5.0, and that `closeAllConnections()` does not destroy sockets upgraded to WebSocket. There is no guide to creating a WebSocket server.
Sources: http.md:4229-4236, http.md:1702-1716

## na-25
Answer: NOT DOCUMENTED. The documents give header limits (`maxHeaderSize` 16 KiB, `maxHeadersCount` 2000) and `maxRequestsPerSocket` (default 0, meaning no limit), but no default limit on request body size.
Sources: http.md:3749-3764, http.md:1818-1826, http.md:1876-1891