## na-01
Answer: By default an EventEmitter allows 10 listeners for any single event. That is not a hard limit. Node still lets you add more listeners, but it prints a "possible EventEmitter memory leak" trace warning to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. Setting it to a value that is not a positive number throws a `RangeError`.
Sources: events.md:1150-1172

## na-02
Answer: The default backlog is 511 (not 512). The queue length you actually get is decided by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:402-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, Node sets it to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds) of inactivity after the last response is written; then the socket is destroyed. Setting it to 0 turns the keep-alive timeout off. A change only affects new connections.
Sources: http.md:1913-1933; https.md:225-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with `--max-http-header-size`, or per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764; http.md:3553-3556; cli.md:1594-1606

## na-06
Answer: `cost` (N) must be a power of two greater than one. The default is 16384. This applies to both `crypto.scrypt` and `crypto.scryptSync`.
Sources: crypto.md:5155-5160; crypto.md:5242-5244

## na-07
Answer: Exit code `9` (Invalid Argument). It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode is different: there the default is 16 (objects).
Sources: stream.md:3456-3468; stream.md:3973-3976

## na-09
Answer: The default is round-robin: the primary process accepts connections and hands them to the workers in turn. It is not the same on every OS. Round-robin is the default on all platforms except Windows. The other method is for the primary to create the listen socket and send it to the workers, which then accept connections directly. In practice that method tends to spread the load very unevenly.
Sources: cluster.md:90-115

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and then an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1512; errors.md:2418-2429

## na-11
Answer: Use `'ax'`, which works like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive `'x'` flag (`O_EXCL`) may not work on network file systems.
Sources: fs.md:8283-8293; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2248-2258

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve CAA records, for example `[{critical: 0, iodef: ...}, {critical: 128, issue: ...}]`.
Sources: dns.md:592-615; dns.md:1293-1307

## na-14
Answer: Port 21. If you set the port to the scheme's default, `url.port` becomes the empty string.
Sources: url.md:370-405

## na-15
Answer: `'iso-8859-2'`. `latin2` is listed as one of its aliases among the encodings supported with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe(size)` uses the pre-allocated internal pool only when `size` is less than `Buffer.poolSize >>> 1`, that is, half the pool size rounded down. A nearby sentence says "less than or equal to half". `Buffer.alloc()` never uses the pool. `Buffer.poolSize` defaults to 8192 bytes, and you can change it.
Sources: buffer.md:826-838; buffer.md:1496-1505

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`. Note also that V8 options such as `--max-old-space-size` are not supported in a Worker's `execArgv`.
Sources: worker_threads.md:1145-1152; worker_threads.md:1175-1182

## na-18
Answer: It creates a race condition, because other processes can change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated; the docs point to `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2711-2728; fs.md:2754-2758

## na-19
Answer: By default it runs `os.availableParallelism() - 1` test files at once. Yes, isolation changes this: with `--experimental-test-isolation` (or `isolation`) set to `'none'`, `--test-concurrency` is ignored and concurrency is 1, because all files run in the current process. The default isolation is `'process'`.
Sources: cli.md:2274-2286; test.md:1295-1298

## na-20
Answer: No. `basename` compares the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`. This is true even though Windows treats file names case-insensitively.
Sources: path.md:69-104

## na-21
Answer: NOT DOCUMENTED. Neither GraphQL nor MongoDB appears anywhere in the documentation.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Neither Kubernetes nor PostgreSQL appears anywhere in the documentation.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs say that once `server.maxConnections` is reached, Node closes new connections, or in cluster mode routes them to another worker unless `dropMaxConnection` is true. They also say that since v21.0.0 a value of 0 drops all incoming connections, where it used to mean Infinity. No default value is given.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The docs only mention `WebSocket` as a browser-compatible implementation (added in v22.5.0) and show a raw HTTP `'upgrade'` event echo example that does not implement the WebSocket protocol. They do not describe how to build a WebSocket server with built-in modules.
Sources: http.md:4229-4236; http.md:706-808

## na-25
Answer: NOT DOCUMENTED. No default request-body size limit is described for `http.createServer`. The only limits documented are header limits (`maxHeaderSize` 16 KiB, `maxHeadersCount` 2000) and the advice to use `Content-Length` to limit body size.
Sources: http.md:3478-3559; http.md:1070-1074; http.md:401-435