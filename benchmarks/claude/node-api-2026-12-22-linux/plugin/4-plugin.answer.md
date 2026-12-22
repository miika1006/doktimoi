## na-01
Answer: By default an `EventEmitter` allows up to 10 listeners for any single event. This is not a hard cap. Node keeps adding listeners past that number but prints a warning to stderr about a "possible EventEmitter memory leak" (`MaxListenersExceededWarning`). You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for every emitter with `events.defaultMaxListeners`. The global setting also affects emitters created before the change, but `setMaxListeners` on an emitter still takes precedence. If `defaultMaxListeners` is not a positive number, a `RangeError` is thrown.
Sources: events.md:1150-1172, process.md:631-638

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings, such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:415-424

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: The default `server.keepAliveTimeout` is 5000 ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket. If new data arrives in that time, the regular `server.timeout` is reset. A value of 0 turns the keep-alive timeout off. Changing the value only affects new connections. `https.Server` has the same 5000 ms default.
Sources: http.md:1919-1933, https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with the `--max-http-header-size` CLI option, or per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764, http.md:3553-3559, cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. Only one of `cost` and `N` may be given. It is an error when roughly `128 * N * r > maxmem`, and `maxmem` defaults to 32 * 1024 * 1024.
Sources: crypto.md:5155-5160, crypto.md:5239-5253

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default `highWaterMark` is 65536 (64 KiB). Object mode differs: its default is 16 objects. You can change these defaults with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3464-3481

## na-09
Answer: By default the primary process uses round-robin: it listens on the port, accepts new connections and hands them to the workers in turn, with some built-in logic to avoid overloading a worker. It is not the same on every OS: round-robin is the default on all platforms except Windows. The other method is for the primary to create the listen socket and send it to the workers, which then accept connections directly. In practice that method tends to spread the load very unevenly.
Sources: cluster.md:98-115

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode `util.parseArgs()` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION` when an argument is not configured in `options`. It also throws when an argument does not match its configured `type`. With `strict: false` it does not throw.
Sources: util.md:1509-1512, errors.md:2426-2429

## na-11
Answer: `'ax'` works like `'a'` (append, creating the file if needed) but fails if the path exists. `'ax+'` does the same for read and append. The exclusive `x` flag is `O_EXCL`. On POSIX it also fails on a symbolic link, even one pointing to a path that does not exist, and it might not work on network file systems.
Sources: fs.md:8283-8297, fs.md:8337-8340

## na-12
Answer: NOT DOCUMENTED. The `fs.constants` table lists `S_IWUSR` as "File mode indicating writable by owner", but none of the passages I read give its octal value. They only warn that raw mode values above `0o777` can behave differently across platforms.
Sources: fs.md:7911-7925, fs.md:2289-2292

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It returns an array of certification authority authorization records, for example `{critical: 0, iodef: ...}`.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: 21. If you set the port to the scheme's default, `url.port` becomes an empty string.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'`. It is listed among the encodings supported by default with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe(size)` uses the pre-allocated internal pool only when `size` is less than `Buffer.poolSize >>> 1`, which is the floor of half the pool size. The pool is also used by `Buffer.from(array)`, `Buffer.from(string)` and `Buffer.concat()`. A later passage in the same section says "less than or equal to half". `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838, buffer.md:1496-1505

## na-17
Answer: The command-line argument `--max-old-space-size` wins. If it is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options such as `--max-old-space-size` are not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1175-1187

## na-18
Answer: Checking with `fs.exists()` before `fs.open()`, `fs.readFile()` or `fs.writeFile()` creates a race condition: another process can change the file between the two calls. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists()` is also deprecated; the docs say to use `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2728, fs.md:2754-2782

## na-19
Answer: By default the test runner CLI runs up to `os.availableParallelism() - 1` test files at once (`--test-concurrency`). Yes, it changes: if `--experimental-test-isolation` is set to `'none'`, the flag is ignored and concurrency is 1, with all files running in the current process. The default isolation is `'process'`, which runs each file in its own child process.
Sources: cli.md:2274-2286, test.md:1294-1297

## na-20
Answer: No. `basename` treats the extension as case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`. This happens even though Windows usually treats file names case-insensitively.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. Neither GraphQL nor MongoDB appears anywhere in the documents.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Neither Kubernetes nor PostgreSQL appears anywhere in the documents.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs say what happens when the `server.maxConnections` threshold is reached: outside cluster mode the connection is closed, and in cluster mode it is routed to another worker unless `dropMaxConnection` is `true`. They also note that since v21.0.0 a value of 0 drops all connections (previously 0 meant Infinity), but they give no default value.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The only built-in `WebSocket` documented is a browser-compatible client (added in v22.5.0). The HTTP docs do show an `'upgrade'` event example where a server writes a raw "101 Web Socket Protocol Handshake" response and echoes the socket, but there is no WebSocket server API.
Sources: http.md:4229-4236, http.md:769-808

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` options include a header-size limit (`maxHeaderSize`, default 16384 bytes), but no limit on request body size.
Sources: http.md:3517-3559