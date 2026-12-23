## na-01
Answer: The default is 10 listeners per event. Adding more triggers a "possible EventEmitter memory leak" warning (`MaxListenersExceededWarning`) on stderr. It is not a hard cap: the emitter still accepts the extra listeners. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. Changing the default also affects emitters created before the change, and `setMaxListeners` takes precedence over it. Setting `defaultMaxListeners` to anything other than a positive number throws a `RangeError`.
Sources: events.md:1150-1172, events.md:1194-1201, process.md:631-641

## na-02
Answer: 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:416-426

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: 5000 ms (5 seconds) by default (`server.keepAliveTimeout`). If new data arrives before this timeout fires, the server resets its regular inactivity timeout (`server.timeout`). You can also set it with the `keepAliveTimeout` option of `http.createServer`.
Sources: http.md:1913-1925, http.md:3546-3555

## na-05
Answer: 16 KiB. It did change: in v13.13.0 the default went from 8 KiB to 16 KiB. You can change it with the `--max-http-header-size` CLI option, or for one server or request with the `maxHeaderSize` option.
Sources: cli.md:1594-1606, http.md:3749-3764

## na-06
Answer: `cost` (alias `N`, but only one of the two may be given) must be a power of two greater than one. The default is 16384.
Sources: crypto.md:5155-5164, crypto.md:5239-5248

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was specified, or an option that needs a value was given without one.
Sources: process.md:4348-4356

## na-08
Answer: The default highWaterMark is 65536 bytes (64 KiB). Object mode differs: its default is 16. You can read and change these defaults with `stream.getDefaultHighWaterMark(objectMode)` and `stream.setDefaultHighWaterMark(objectMode, value)`.
Sources: stream.md:3456-3481

## na-09
Answer: By default the primary process accepts connections and hands them to workers in round-robin order (`SCHED_RR`), with some built-in logic to avoid overloading a worker. This is not the same everywhere: it is the default on every OS except Windows. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. The other policy, `SCHED_NONE`, leaves distribution to the OS. The setting is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:90-105, cluster.md:879-892

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Set `strict: false` and it won't throw. `allowPositionals` defaults to `false` when `strict` is `true`, otherwise `true`.
Sources: util.md:1509-1522, errors.md:2418-2429

## na-11
Answer: `'ax'`, which is like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending.
Sources: fs.md:8281-8300

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2254-2262

## na-13
Answer: `dns.resolveCaa()`, or `dnsPromises.resolveCaa()` in the promises API. It is the shorthand for the `'CAA'` rrtype.
Sources: dns.md:432-437, dns.md:1194-1199

## na-14
Answer: 21. If you set the port to a scheme's default port, `url.port` becomes the empty string.
Sources: url.md:370-410

## na-15
Answer: `'iso-8859-2'`. `latin2` is one of its aliases in the encodings supported with full ICU data.
Sources: util.md:1990-1991

## na-16
Answer: The documents say it two ways. In one place, `allocUnsafe` uses the pool only when `size` is less than `Buffer.poolSize >>> 1`, which is 4 KiB with the default pool size. In other places, the pool is used if `size` is less than or equal to half of `Buffer.poolSize`. `Buffer.poolSize` defaults to 8192 bytes and can be modified. `Buffer.alloc()` and `Buffer.allocUnsafeSlow()` never use the pool.
Sources: buffer.md:826-838, buffer.md:867-872, buffer.md:1496-1505, buffer.md:5477-5483

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1169-1184

## na-18
Answer: It creates a race condition, because another process can change the file between the two calls. Open, read or write the file directly and handle the error if it does not exist (for example, `EEXIST` with the `'wx'` flag).
Sources: fs.md:2754-2816

## na-19
Answer: By default up to `os.availableParallelism() - 1` test files run at once (set with `--test-concurrency`). Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is one. The default isolation mode is `'process'`.
Sources: cli.md:2274-2286, cli.md:1129-1141, test.md:1290-1298

## na-20
Answer: No. `basename` compares the extension case-sensitively, even though Windows usually treats file names as case-insensitive. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:91-109

## na-21
Answer: NOT DOCUMENTED. Neither GraphQL nor MongoDB appears anywhere in the documents.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Neither Kubernetes nor PostgreSQL appears anywhere in the documents.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs give no default for `server.maxConnections`. They say that since v21.0.0 setting it to `0` drops all incoming connections (before, `0` meant `Infinity`). They also describe what happens at the threshold: outside cluster mode the connection is closed; in cluster mode it goes to another worker unless `dropMaxConnection` is `true`.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The docs only describe `WebSocket` as a browser-compatible implementation, stable since v22.4.0, which can be disabled with `--no-experimental-websocket`. They do not describe a built-in WebSocket server.
Sources: globals.md:1150-1168, http.md:4229-4236

## na-25
Answer: NOT DOCUMENTED. The docs give no default request body size limit for `http.createServer`. They only document header limits (`maxHeaderSize` 16 KiB, `maxHeadersCount` 2000) and the `Content-Length` mismatch check.
Sources: http.md:3546-3555, http.md:1818-1826, http.md:426-435