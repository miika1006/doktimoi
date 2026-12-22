## na-01
Answer: By default you can register 10 listeners for any single event. This is not a hard cap. The EventEmitter still accepts more listeners, but it prints a trace warning to stderr saying a "possible EventEmitter memory leak" was detected. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. That value must be a positive number, otherwise a `RangeError` is thrown. The `--trace-warnings` flag shows the stack trace for the warning.
Sources: events.md:1150-1172, events.md:1194-1195

## na-02
Answer: The default `backlog` is 511 (not 512). The OS sets the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:402-426

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket. A value of 0 turns off the keep-alive timeout. A change to this value only applies to new connections.
Sources: http.md:1913-1933, https.md:225-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with `--max-http-header-size`, or per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764, http.md:3553-3556, cli.md:1594-1606

## na-06
Answer: `cost` (N) must be a power of two greater than one. The default is 16384. This applies to both `crypto.scrypt` and `crypto.scryptSync`.
Sources: crypto.md:5159-5160, crypto.md:5242-5244

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default highWaterMark is 65536 bytes (64 KiB). Object mode differs: its default is 16 (objects). You can change the defaults with `stream.setDefaultHighWaterMark(objectMode, value)`.
Sources: stream.md:3456-3481

## na-09
Answer: The default is round-robin (`SCHED_RR`). The primary process accepts connections and hands them to workers in turn, with some logic to avoid overloading one worker. It is not the same on every OS: Windows is the exception. The other approach is `SCHED_NONE`, where the primary sends the listen socket to workers and they accept connections directly. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`).
Sources: cluster.md:90-109, cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. It also throws when an argument does not match its configured `type`. Set `strict: false` to avoid the error.
Sources: util.md:1494-1512, errors.md:2418-2429

## na-11
Answer: `'ax'` works like `'a'` (append, create the file if missing) but fails if the path exists. `'ax+'` is the read-and-append version. The exclusive `x` flag (`O_EXCL`) might not work with network file systems.
Sources: fs.md:8281-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2248-2264

## na-13
Answer: `dns.resolveCaa(hostname, callback)` returns CAA records, and so does the promise version `dnsPromises.resolveCaa(hostname)`. The result is an array of objects such as `{critical: 0, iodef: ...}` or `{critical: 128, issue: ...}`.
Sources: dns.md:592-615, dns.md:1293-1307

## na-14
Answer: Port 21. If you set the port to the scheme's default, `url.port` becomes the empty string `''`.
Sources: url.md:370-401

## na-15
Answer: `'latin2'` is an alias for `'iso-8859-2'`. This is listed in the table of encodings supported by default with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe(size)` uses the pre-allocated internal pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). The `allocUnsafe(size).fill(fill)` passage words it as "less than or equal to half". `Buffer.alloc()` never uses the pool. The documents I found do not give the default value of `Buffer.poolSize`.
Sources: buffer.md:826-838

## na-17
Answer: `--max-old-space-size` wins: if it is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Separately, V8 options such as `--max-old-space-size` are not supported inside a Worker's `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1175-1182

## na-18
Answer: It creates a race condition, because another process may change the file between the two calls. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists()` is also deprecated; use `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2728, fs.md:2754-2758

## na-19
Answer: By default it runs `os.availableParallelism() - 1` test files at once (`--test-concurrency`). Yes, turning isolation off changes this: with `--experimental-test-isolation` set to `'none'`, the flag is ignored and concurrency is 1. In `run()`, `isolation` defaults to `'process'` (each file in its own child process), and `'none'` runs all files in the current process.
Sources: cli.md:2274-2286, test.md:1294-1297

## na-20
Answer: No. `basename` compares the suffix case-sensitively, even on Windows: `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:69-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB at all.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL at all.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The documents describe what happens when the `server.maxConnections` threshold is reached (outside cluster mode the connection is closed; in cluster mode it is routed to another worker unless `dropMaxConnection` is true), but give no default value. Since v21.0.0, a value of 0 drops all incoming connections, where it used to mean Infinity.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The documents only describe a browser-compatible `WebSocket` client (added in v22.5.0). The closest server-side material is an `http` `'upgrade'` example that writes a 101 handshake by hand and echoes the socket; it is not a WebSocket server API.
Sources: http.md:4229-4236, http.md:706-808

## na-25
Answer: NOT DOCUMENTED. The documents give no default request body size limit for `http.createServer`. They only cover the header size limit (`maxHeaderSize`, 16 KiB) and say to use the `Content-Length` header to limit a response body.
Sources: http.md:3478-3559, http.md:401-435