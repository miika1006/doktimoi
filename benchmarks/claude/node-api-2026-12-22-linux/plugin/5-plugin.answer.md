## na-01
Answer: The default is 10 listeners for any single event. It is not a hard cap. Node still lets you add more listeners, but it prints a "possible EventEmitter memory leak" trace warning to stderr (a `MaxListenersExceededWarning`). You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. `setMaxListeners` takes precedence over the global default. Setting `events.defaultMaxListeners` to a value that is not a positive number throws a `RangeError`.
Sources: events.md:1156-1182, events.md:1197-1201

## na-02
Answer: The default backlog is 511 (not 512). The actual queue length is set by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: 5000 ms (5 seconds) by default (`keepAliveTimeout`). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:3548-3552, https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with `--max-http-header-size` or per server/request with the `maxHeaderSize` option. It did change: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3757-3764, http.md:3553-3559, cli.md:1606

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You can specify only one of `cost` and `N`.
Sources: crypto.md:5242-5247

## na-07
Answer: Exit code 9 (Invalid Argument). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4363

## na-08
Answer: The default is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects.
Sources: stream.md:3464-3468, stream.md:3973-3978

## na-09
Answer: The default is round-robin (`cluster.SCHED_RR`) on every OS except Windows, which uses `SCHED_NONE` and leaves distribution to the OS. You can set it with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false`, no error is thrown.
Sources: util.md:1509-1515, errors.md:2426-2429

## na-11
Answer: `'ax'`, which is like `'a'` but fails if the path exists. `'ax+'` does the same for read and append. The exclusive flag (`O_EXCL`) might not work on network file systems.
Sources: fs.md:8286-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200`. On Windows only the write permission can be changed, and there is no distinction between owner, group and others.
Sources: fs.md:2254-2260, fs.md:2294-2296

## na-13
Answer: `dns.resolveCaa(hostname, callback)`. The promise version is `dnsPromises.resolveCaa(hostname)`. Both were added in v15.0.0 and v14.17.0.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: 21.
Sources: url.md:388-405

## na-15
Answer: `'iso-8859-2'`. The table that lists this alias covers the encodings supported with full ICU data.
Sources: util.md:1988-1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). The default `Buffer.poolSize` is 8192 bytes, and you can change it.
Sources: buffer.md:826-830, buffer.md:1502-1505

## na-17
Answer: The `--max-old-space-size` command-line argument wins; it overrides `resourceLimits.maxOldGenerationSizeMb`. Note also that V8 options like `--max-old-space-size` are not supported inside the Worker's `execArgv`.
Sources: worker_threads.md:1175-1185, worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because other processes may change the file between the two calls. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated, and its callback is inconsistent with other Node callbacks (it gets only a boolean, no `err`). Use `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2728, fs.md:2744-2749, fs.md:2754-2758

## na-19
Answer: The default is `os.availableParallelism() - 1` (set with `--test-concurrency`). Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1.
Sources: cli.md:2283-2286

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`, even though Windows treats file names case-insensitively.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB anywhere.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL anywhere.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs give no default for `server.maxConnections`. They only say that once the limit is reached, Node closes new connections (or in cluster mode routes them to another worker by default), and that since v21.0.0 a value of 0 drops all connections instead of meaning Infinity.
Sources: net.md:612-621

## na-24
Answer: NOT DOCUMENTED. There is no built-in WebSocket server. The docs only describe a browser-compatible `WebSocket` client global (added v22.5.0), and an `http` `'upgrade'` example that writes a 101 handshake by hand and echoes the socket.
Sources: http.md:4236, http.md:712-767

## na-25
Answer: NOT DOCUMENTED. The docs give no default request body size limit. They document header limits (`maxHeaderSize` of 16 KiB) and say a `Content-Length` header can be set to limit the size of a response body.
Sources: http.md:3553-3559, http.md:401-435