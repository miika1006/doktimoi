## na-01
Answer: The default is 10 listeners per event. It is not a hard limit: the EventEmitter still accepts more listeners, but prints a trace warning to stderr saying a "possible EventEmitter memory leak" was detected. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. That value must be a positive number, or a `RangeError` is thrown.
Sources: events.md:1156-1182

## na-02
Answer: 511 (not 512). The actual queue length is decided by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-243

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds) of inactivity after the last response is written. After that the socket is destroyed. A value of 0 turns the keep-alive timeout off. Changing it only affects new connections.
Sources: http.md:1919-1933; https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes), set with `--max-http-header-size` and readable through the read-only `http.maxHeaderSize`. Servers and client requests can override it with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606; http.md:3757-3764; http.md:3838-3841

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one, and the default is 16384. Only one of `cost` and `N` may be given.
Sources: crypto.md:5242-5249; crypto.md:5155-5158

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default is 65536 bytes (64 KiB). Object mode differs: there the default is 16 objects. `stream.getDefaultHighWaterMark(objectMode)` returns these defaults.
Sources: stream.md:3464-3468; stream.md:3973-3976

## na-09
Answer: By default the primary process accepts connections and hands them to workers in round-robin order, with some logic to avoid overloading one worker. This is the default on every platform except Windows. The other method is for the primary to create the listen socket and send it to the workers, which then accept connections directly. In practice that second method tends to spread load very unevenly.
Sources: cluster.md:98-115

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Set `strict: false` to stop it from throwing.
Sources: util.md:1509-1512; errors.md:2426-2427

## na-11
Answer: `'ax'`, which is like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag (`O_EXCL`) may not work on network file systems.
Sources: fs.md:8286-8295; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2254-2258

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve CAA records.
Sources: dns.md:611-615; dns.md:1301-1307

## na-14
Answer: 21.
Sources: url.md:389-399

## na-15
Answer: `'iso-8859-2'`. This alias is listed among the encodings supported with full ICU data.
Sources: util.md:1988-1991

## na-16
Answer: `Buffer.allocUnsafe(size)` uses the internal pool when `size` is less than or equal to half of `Buffer.poolSize`. `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc` never uses the pool.
Sources: buffer.md:832-838; buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options like `--max-old-space-size` are not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1180-1182; worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because other processes may change the file between the check and the open, read or write call. Open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback takes only a boolean, which is inconsistent with other Node callbacks.
Sources: fs.md:2728; fs.md:2745-2758

## na-19
Answer: With the CLI, `--test-concurrency` defaults to `os.availableParallelism() - 1` test files. If `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1. The programmatic `run()` is different: its `concurrency` defaults to `false`, meaning one file at a time, while `true` means `os.availableParallelism() - 1`. Its `isolation` defaults to `'process'`, and `'none'` runs all files in the current process.
Sources: cli.md:2283-2286; test.md:1271-1281; test.md:1294-1297

## na-20
Answer: No. `basename` compares the suffix case-sensitively, even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. GraphQL and MongoDB do not appear anywhere in the documentation.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Kubernetes and PostgreSQL do not appear anywhere in the documentation.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs list `server.maxConnections` as an integer with no default. They do say what happens at the threshold: outside cluster mode the connection is closed, and in cluster mode it is routed to another worker unless `dropMaxConnection` is set. Since v21.0.0, a value of 0 drops all connections; before that, 0 meant Infinity.
Sources: net.md:612-621

## na-24
Answer: NOT DOCUMENTED. The docs only describe a browser-compatible `WebSocket` client global (stable, can be turned off with `--no-experimental-websocket`). There is also an HTTP `'upgrade'` example that writes a raw 101 handshake by hand and echoes the socket, but no WebSocket server API.
Sources: globals.md:1165-1168; http.md:4236; http.md:769-808

## na-25
Answer: NOT DOCUMENTED. The docs give no default body-size limit. Related defaults they do give: `server.requestTimeout` is 300000 ms for receiving the whole request (a 408 response if it expires), `server.maxRequestsPerSocket` is 0 (no limit), and the header limit is 16 KiB.
Sources: http.md:1839-1849; http.md:1882-1891; http.md:3757-3764