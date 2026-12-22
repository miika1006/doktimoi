## na-01
Answer: By default, a single event can have up to 10 listeners. This is not a hard cap: Node lets you add more, but it prints a "possible EventEmitter memory leak" trace warning to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. That value must be a positive number, otherwise a `RangeError` is thrown.
Sources: events.md:1156-1172

## na-02
Answer: The default `backlog` is 511 (not 512). The actual queue length is set by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default `delay` is 1.
Sources: timers.md:234-248

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds) of inactivity after the last response is written; then the socket is destroyed. Setting it to 0 turns off the keep-alive timeout. Changing it only affects new connections.
Sources: http.md:1919-1933; https.md:231-233

## na-05
Answer: The default limit is 16 KiB (16384 bytes). You can change it with `--max-http-header-size` or the `maxHeaderSize` option for servers and requests. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3757-3764; http.md:3553-3559; cli.md:1594-1606

## na-06
Answer: `cost` (N) must be a power of two greater than one. The default is 16384.
Sources: crypto.md:5242-5244; crypto.md:5155-5174

## na-07
Answer: Exit code 9 (Invalid Argument). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 (objects). `stream.getDefaultHighWaterMark(objectMode)` returns this default.
Sources: stream.md:3464-3468; stream.md:3973-3981

## na-09
Answer: By default it uses round-robin (`SCHED_RR`): the primary process accepts connections and spreads them across the workers. It is not the same on every OS. Round-robin is the default everywhere except Windows. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. You can change the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`).
Sources: cluster.md:98-105; cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared argument throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false`, it does not throw.
Sources: util.md:1509-1512; errors.md:2426-2429

## na-11
Answer: Use `'ax'`, which works like `'a'` (append) but fails if the path exists. `'ax+'` is the read-and-append version that also fails if the path exists.
Sources: fs.md:8283-8297

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both return CAA records.
Sources: dns.md:606-615; dns.md:1301-1307

## na-14
Answer: Port 21.
Sources: url.md:388-398

## na-15
Answer: `'iso-8859-2'`. This is listed among the encodings supported with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe(size)` uses the internal pool when `size` is less than or equal to half of `Buffer.poolSize`. `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc` never uses the pool.
Sources: buffer.md:832-838; buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options like `--max-old-space-size` are not supported in the Worker's own `execArgv`.
Sources: worker_threads.md:1175-1185; worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because other processes may change the file's state between the check and the open. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback parameters are inconsistent with other Node callbacks.
Sources: fs.md:2728-2760

## na-19
Answer: By default, the test runner runs `os.availableParallelism() - 1` test files at once. Yes, that changes without isolation: if `--experimental-test-isolation` is `'none'`, the concurrency flag is ignored and concurrency is 1, with all files running in the current process.
Sources: cli.md:2283-2286; test.md:1294-1297

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`. This holds even though Windows usually treats file names case-insensitively.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB at all.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL at all.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs describe what happens when `server.maxConnections` is reached and say that since v21.0.0 a value of 0 drops all incoming connections (before, 0 meant `Infinity`), but they state no default value.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. The docs only mention a browser-compatible `WebSocket` implementation (added in v22.5.0) and note that `closeAllConnections()` does not destroy sockets upgraded to WebSocket; they give no instructions for building a WebSocket server.
Sources: http.md:4229-4236; http.md:1708-1711

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` docs give limits for header size (16 KiB default) and `maxRequestsPerSocket` (default 0, no limit), but no limit on request body size.
Sources: http.md:3517-3559; http.md:1882-1891