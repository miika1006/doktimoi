## na-01
Answer: The default is 10 listeners per event. It is not a hard cap. Node still lets you add more listeners, but it prints a trace warning to stderr saying a "possible EventEmitter memory leak" was detected. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. If that value is not a positive number, a `RangeError` is thrown.
Sources: events.md:1156-1161, events.md:1168-1172

## na-02
Answer: The `backlog` defaults to 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default `delay` is 1.
Sources: timers.md:234-248

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds). Setting it to 0 turns off the keep-alive timeout. A change only affects new connections, not existing ones. `https.Server` uses the same default.
Sources: http.md:1919-1933, https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with `--max-http-header-size`, or with the `maxHeaderSize` option for a server or client request. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3757-3764, http.md:3553-3559, cli.md:1594-1606

## na-06
Answer: `cost` (N) must be a power of two greater than one. The default is 16384.
Sources: crypto.md:5242-5244, crypto.md:5155-5174

## na-07
Answer: Exit code 9 (Invalid Argument). It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4363

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects. You can change the defaults with `stream.setDefaultHighWaterMark(objectMode, value)`.
Sources: stream.md:3464-3468, stream.md:3478-3481

## na-09
Answer: By default it uses round-robin: the primary process accepts connections and hands them to workers in turn, with some logic to avoid overloading a worker. This is the default on every platform except Windows. The other method is for the primary to create the listen socket and send it to workers, which then accept connections directly. That method can in theory perform better, but in practice the load is often very unbalanced.
Sources: cluster.md:98-115

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an argument that is not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Strict mode also throws when an argument does not match its configured `type`. With `strict: false`, unknown arguments do not throw.
Sources: util.md:1509-1512, errors.md:2426-2429

## na-11
Answer: Use `'ax'`, which works like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag `x` (`O_EXCL`) may not work on network file systems.
Sources: fs.md:8283-8297, fs.md:8337-8340

## na-12
Answer: NOT DOCUMENTED. The documents list `S_IWUSR` as "File mode indicating writable by owner", but they give no octal value for it.
Sources: fs.md:7900-7937

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` for the promise version. It returns an array of CAA objects, for example `{critical: 0, iodef: ...}`.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: Port 21.
Sources: url.md:388-405

## na-15
Answer: `'iso-8859-2'`. `latin2` is one of its aliases, along with `l2`, `iso8859-2` and others. This table is for encodings supported by default with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: The pool is used only when `size` is less than `Buffer.poolSize >>> 1` (half of `poolSize`, rounded down). Another passage of the same section says "less than or equal to half". `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins: if it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that you cannot pass V8 options like `--max-old-space-size` through a Worker's `execArgv`.
Sources: worker_threads.md:1175-1185, worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because other processes can change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated; use `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2728, fs.md:2754-2782

## na-19
Answer: By default it runs `os.availableParallelism() - 1` test files at once (set with `--test-concurrency`). Yes, it changes: if isolation is set to `'none'`, the concurrency flag is ignored and concurrency is 1, with all test files running in the current process.
Sources: cli.md:2283-2286, test.md:1294-1297

## na-20
Answer: No. `basename` treats the suffix as case-sensitive even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB anywhere.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL anywhere.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The documents say what happens when the `maxConnections` threshold is reached: outside cluster mode the connection is closed, and in cluster mode it is routed to another worker unless `dropMaxConnection` is set. Since v21.0.0, setting it to 0 drops all connections (before that, 0 meant Infinity). They give no default value.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The documents describe only a browser-compatible `WebSocket` implementation (added in v22.5.0). They mention WebSocket only in passing elsewhere, such as upgraded sockets and HTTP/2 extended CONNECT, and give no steps for building a WebSocket server.
Sources: http.md:4229-4237, http.md:1708-1716, http2.md:3729-3733

## na-25
Answer: NOT DOCUMENTED. The documents give a 16 KiB default limit for headers (`maxHeaderSize`) but no default limit on request body size.
Sources: http.md:3517-3559, http.md:401-435