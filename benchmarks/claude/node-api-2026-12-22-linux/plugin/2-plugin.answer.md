## na-01
Answer: By default an EventEmitter prints a warning once more than 10 listeners are added for a single event. This is not a hard cap. Node still adds the extra listeners, but it writes a "possible EventEmitter memory leak" warning (`MaxListenersExceededWarning`) to stderr. You can change the limit per emitter with `emitter.setMaxListeners(n)`; `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, which throws a `RangeError` if the value is not a positive number. `setMaxListeners` takes precedence over `defaultMaxListeners`.
Sources: events.md:1015-1024, events.md:1156-1201

## na-02
Answer: The default backlog is 511 (not 512). The actual queue length is set by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:409-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: The default `keepAliveTimeout` is 5000 ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response before it destroys the socket.
Sources: http.md:3548-3552, https.md:231-233

## na-05
Answer: The default is 16384 bytes (16 KiB), set by `--max-http-header-size` and the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default maximum header size went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606, http.md:3517-3577

## na-07
Answer: Exit code 9 (Invalid Argument). It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4363

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You may set only one of `cost` and `N`. The memory check `maxmem` applies: it is an error when roughly `128 * N * r > maxmem`, and `maxmem` defaults to 32 MiB.
Sources: crypto.md:5155-5180, crypto.md:5242-5247

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode is different: there the default is 16 (objects). `stream.getDefaultHighWaterMark(objectMode)` returns these values.
Sources: stream.md:3464-3468, stream.md:3973-3978

## na-09
Answer: The default is round-robin: the primary process accepts connections and spreads them across workers, with some logic to avoid overloading a worker. This is the default on every platform except Windows. The other method is for the primary to create the listen socket and send it to workers, which then accept connections themselves. That method should in theory perform best, but in practice the distribution is often very unbalanced.
Sources: cluster.md:98-115

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument that is not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1515, errors.md:2426-2429

## na-11
Answer: `'ax'`: it works like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag `x` (O_EXCL) might not work with network file systems.
Sources: fs.md:8286-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner). On Windows only the write permission can be changed.
Sources: fs.md:2254-2260, fs.md:2294-2296

## na-13
Answer: `resolveCaa(hostname)`, for example `dnsPromises.resolveCaa()`. It returns an array of certification authority authorization records, such as `{critical: 0, iodef: ...}`.
Sources: dns.md:1301-1307

## na-14
Answer: Port 21. If you set the port to the scheme's default, `url.port` becomes the empty string.
Sources: url.md:381-405

## na-15
Answer: `'iso-8859-2'`. `latin2` is one of its aliases. This is listed in the table of encodings supported with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe(size)` uses the internal pool when `size` is less than or equal to half of `Buffer.poolSize`. `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:832-838, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note also that V8 options such as `--max-old-space-size` are not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1180-1189

## na-18
Answer: It creates a race condition, because other processes can change the file's state between the check and the open. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback does not follow the usual `err`-first pattern.
Sources: fs.md:2728-2760

## na-19
Answer: For the test runner CLI (`--test-concurrency`), the default is `os.availableParallelism() - 1` test files at once. If isolation is `'none'`, the flag is ignored and concurrency is one. With the programmatic `run()`, `concurrency` defaults to `false`, which means one file at a time; `true` means `os.availableParallelism() - 1`.
Sources: cli.md:2274-2286, test.md:1271-1297

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`, even though Windows itself is usually case-insensitive.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. Neither "GraphQL" nor "MongoDB" appears anywhere in the documents.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Neither "Kubernetes" nor "PostgreSQL" appears anywhere in the documents.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The documents describe `server.maxConnections` as an integer threshold without giving a default. When it is reached, connections are closed outside cluster mode, or routed to another worker in cluster mode unless `dropMaxConnection` is set. Since v21.0.0, setting it to `0` drops all connections; before that, `0` meant `Infinity`.
Sources: net.md:612-621, net.md:629-631

## na-24
Answer: NOT DOCUMENTED. The documents only describe a browser-compatible `WebSocket` client (added in v22.5.0) and an HTTP `'upgrade'` event example that writes a 101 handshake and echoes the socket. There is no built-in WebSocket server API.
Sources: http.md:4229-4236, http.md:725-767

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` options list no body-size limit. The related limits it gives are `maxHeaderSize` (16 KiB default), `headersTimeout` (60000 ms) and `requestTimeout` (300000 ms).
Sources: http.md:3517-3577