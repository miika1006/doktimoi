## na-01
Answer: By default an EventEmitter prints a warning once more than 10 listeners are added for a single event. That is not a hard cap. Node still lets you add more listeners, but it writes a trace warning ("possible EventEmitter memory leak", name `MaxListenersExceededWarning`) to stderr. You can change the limit per emitter with `emitter.setMaxListeners(n)`, where `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, but `setMaxListeners` takes precedence over it. Setting `defaultMaxListeners` to a value that is not a positive number throws a `RangeError`.
Sources: events.md:1015-1024, events.md:1156-1201

## na-02
Answer: 511 (not 512). The OS sets the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: 5000 ms (5 seconds), set by `keepAliveTimeout`/`server.keepAliveTimeout`. This is how long the server waits for more incoming data after it has finished writing the last response before it destroys the socket.
Sources: http.md:3548-3552, https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with `--max-http-header-size`, or override it per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default rose from 8 KiB to 16 KiB.
Sources: http.md:3749-3764, http.md:3553-3556, cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You may specify only one of `cost` and `N`.
Sources: crypto.md:5242-5247 (`scryptSync`), crypto.md:5159-5160 (`scrypt`)

## na-07
Answer: Exit code 9 (Invalid Argument). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4363

## na-08
Answer: The default is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects. `stream.getDefaultHighWaterMark(objectMode)` returns these defaults.
Sources: stream.md:3464-3468, stream.md:3973-3978

## na-09
Answer: The default policy is round-robin (`SCHED_RR`) on every OS except Windows, where the default leaves distribution to the operating system (`SCHED_NONE`). You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is fixed once the first worker spawns or `.setupPrimary()` is called.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1515, errors.md:2426-2429

## na-11
Answer: Use `'ax'`, which is like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive `x` flag (`O_EXCL`) might not work with network file systems.
Sources: fs.md:8286-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200`.
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It returns an array of objects such as `{critical: 0, iodef: ...}` or `{critical: 128, issue: ...}`.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: 21.
Sources: url.md:388-398

## na-15
Answer: `'iso-8859-2'`. `'latin2'` is one of its aliases in the list of encodings supported by default with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: Buffers come from the pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size). A later paragraph says "less than or equal to half", so the docs are slightly inconsistent here. `Buffer.alloc` never uses the pool. `Buffer.poolSize` defaults to 8192 bytes and can be modified.
Sources: buffer.md:826-838, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Separately, V8 options like `--max-old-space-size` are not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1175-1182, worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because other processes may change the file's state between the two calls. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback takes a single boolean instead of the usual `err`-first signature.
Sources: fs.md:2728, fs.md:2745-2758

## na-19
Answer: The default is `os.availableParallelism() - 1` test files at once (`--test-concurrency`). Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1.
Sources: cli.md:2283-2286

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`. Windows itself usually treats file names case-insensitively, but this function does not.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL. The only deploy-related text covers `corepack pack` for offline deploy images and HTTP timeouts for servers deployed without a reverse proxy.
Sources: corepack.md:92-100, http.md:1839-1849

## na-23
Answer: NOT DOCUMENTED. The docs give `server.maxConnections` only as an {integer} with no default. They say that at the threshold, a server outside cluster mode closes new connections. In cluster mode it routes them to another worker unless `server.dropMaxConnection` is `true`, and it emits a `'drop'` event.
Sources: net.md:612-621, net.md:629-631, net.md:307-317

## na-24
Answer: NOT DOCUMENTED. The docs list only a browser-compatible `WebSocket` client in `http`. They show an `'upgrade'` example that writes a raw 101 handshake and echoes the socket, and they describe the HTTP/2 extended CONNECT protocol (`enableConnectProtocol`) for bootstrapping protocols such as WebSockets. No complete built-in WebSocket server API is documented.
Sources: http.md:4229-4236, http.md:725-767, http2.md:3731-3763

## na-25
Answer: NOT DOCUMENTED. No default request body size limit is documented. The related limits are headers at 16 KiB, `server.requestTimeout` at 300000 ms (which answers 408) and `headersTimeout`.
Sources: http.md:3553-3556, http.md:1839-1849, http.md:1793-1796