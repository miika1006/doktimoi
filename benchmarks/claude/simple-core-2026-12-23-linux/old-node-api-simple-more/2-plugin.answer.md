I answered 21 of the 25 questions from the docs. Four are marked NOT DOCUMENTED: na-21, na-22, na-24 and na-25.

## na-01
Answer: By default you can register up to 10 listeners for any single event. It is not a hard cap: Node still lets you add more, but prints a "possible EventEmitter memory leak" warning to stderr. The warning's name is `MaxListenersExceededWarning`. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. Setting that to anything other than a positive number throws a `RangeError`.
Sources: events.md:1150-1172, events.md:1194-1201, process.md:631-641

## na-02
Answer: 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:416-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are cut down to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: 5000 ms (5 seconds), set by `server.keepAliveTimeout` or the `keepAliveTimeout` option of `createServer`. The timer starts after the server finishes writing the last response. If new data arrives before it fires, the regular inactivity timeout (`server.timeout`) is reset.
Sources: http.md:1913-1925, http.md:3546-3555, https.md:225-233

## na-05
Answer: 16 KiB. Yes, it changed: v13.13.0 raised the default from 8 KiB to 16 KiB. You can change it with `--max-http-header-size`, or per server or request with the `maxHeaderSize` option. `http.maxHeaderSize` lets you read the current value but not change it.
Sources: cli.md:1594-1606, http.md:3749-3764

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You may give only one of `cost` and `N`.
Sources: crypto.md:5155-5164, crypto.md:5239-5248

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4348-4356

## na-08
Answer: 65536 bytes (64 KiB). Object mode is different: there the default is 16 (objects). You can read these defaults with `stream.getDefaultHighWaterMark(objectMode)` and change them with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3456-3481

## na-09
Answer: Round-robin (`SCHED_RR`): the primary process accepts new connections and hands them to the workers in turn, with some logic to avoid overloading a worker. It is not the same on every OS. Round-robin is the default everywhere except Windows. The other policy is `SCHED_NONE`, which leaves distribution to the OS. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. The policy is effectively frozen once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
Sources: cluster.md:90-115, cluster.md:879-892

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and then an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1508-1516, errors.md:2418-2429

## na-11
Answer: `'ax'` works like `'a'` but fails if the path exists. `'ax+'` is the read-and-append version.
Sources: fs.md:8281-8300

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200`.
Sources: fs.md:2254-2262

## na-13
Answer: `dns.resolveCaa(hostname, callback)` returns them. The promise version is `dnsPromises.resolveCaa(hostname)`. It is the shortcut for `rrtype` `'CAA'`.
Sources: dns.md:611-615, dns.md:1293-1307, dns.md:432-437

## na-14
Answer: Port 21.
Sources: url.md:391-398

## na-15
Answer: `'iso-8859-2'`.
Sources: util.md:1990-1991

## na-16
Answer: Only for small allocations, where `size` is less than `Buffer.poolSize >>> 1`, i.e. half the pool size rounded down. With the default pool that is 4 KiB. The pool is 8192 bytes by default, and you can change `Buffer.poolSize`. One section says "less than or equal to half" and says such buffers *may* come from the pool. `Buffer.allocUnsafeSlow()` never uses the pool.
Sources: buffer.md:826-830, buffer.md:867-872, buffer.md:1496-1505, buffer.md:5477-5483

## na-17
Answer: `--max-old-space-size` wins. If it is set on the command line, it overrides the Worker's `maxOldGenerationSizeMb`. These limits apply only to the JS engine. The process may still abort if the system as a whole runs out of memory.
Sources: worker_threads.md:1177-1184

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it does not exist. The same advice applies to `fs.access()`.
Sources: fs.md:2754-2770, fs.md:1984-1996

## na-19
Answer: By default it runs `os.availableParallelism() - 1` files at once, and `--test-concurrency` controls this. Yes, turning off isolation changes it: with `--experimental-test-isolation=none` that flag is ignored and concurrency is 1. The default isolation mode is `'process'`.
Sources: cli.md:2274-2286, cli.md:1129-1141, test.md:1290-1298

## na-20
Answer: No. `basename` compares the suffix case-sensitively even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:91-109

## na-21
Answer: NOT DOCUMENTED. The docs do not mention GraphQL or MongoDB at all.
Sources: none (index search found no source containing "graphql" or "mongodb")

## na-22
Answer: NOT DOCUMENTED. The docs do not mention Kubernetes or PostgreSQL.
Sources: none (index search found no source containing "kubernetes" or "postgresql")

## na-23
Answer: NOT DOCUMENTED. The docs explain what happens when the `server.maxConnections` threshold is reached, but give no default value. Without cluster mode the connection is closed. In cluster mode it is routed to another worker unless `dropMaxConnection` is set. Since v21.0.0, setting it to 0 drops all incoming connections; before that, 0 meant Infinity.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The docs do not describe a built-in WebSocket server. The `WebSocket` global is a browser-compatible implementation, stable since v22.4.0, and can be turned off with `--no-experimental-websocket`. The only server-side material is an HTTP `'upgrade'` echo example that writes the 101 handshake by hand.
Sources: globals.md:1150-1168, http.md:4229-4236, http.md:725-787

## na-25
Answer: NOT DOCUMENTED. The docs give no default size limit for request bodies. The related limits they do document are headers (16 KiB), header count (2000) and `maxRequestsPerSocket` (default 0, no limit).
Sources: http.md:3749-3764, http.md:1815-1826, http.md:1876-1891, http.md:426-435