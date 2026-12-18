## na-01
Answer: By default you can register up to 10 listeners for a single event. This is not a hard cap. Node still lets you add more listeners, but it prints a "possible EventEmitter memory leak" trace warning to stderr (`MaxListenersExceededWarning`). You can change the limit for one emitter with `emitter.setMaxListeners(n)`, which takes precedence. You can change it for all emitters, including ones created earlier, with `events.defaultMaxListeners`. If that value is not a positive number, a `RangeError` is thrown.
Sources: events.md:1150-1193, events.md:1194-1201, process.md:631-638

## na-02
Answer: The `backlog` default is 511 (not 512). The OS sets the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:409-426

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: By default it waits 5000 ms (5 seconds) of inactivity after writing the last response before destroying the socket. This is the `keepAliveTimeout` setting.
Sources: http.md:3548-3552, https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with the `--max-http-header-size` CLI option or the per-server/per-request `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764, http.md:3553-3559, cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`; you may specify only one of the two) must be a power of two greater than one. The default is 16384.
Sources: crypto.md:5242-5247, crypto.md:5159-5160

## na-07
Answer: Exit code 9, Invalid Argument. It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4363

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode is different: there the default is 16 (objects).
Sources: stream.md:3464-3468, stream.md:3973-3978

## na-09
Answer: The default is round-robin (`cluster.SCHED_RR`) on every OS except Windows. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles efficiently. The other policy is `SCHED_NONE`, which leaves distribution to the OS. You can set the policy with `NODE_CLUSTER_SCHED_POLICY` (`'rr'` or `'none'`). The setting is frozen once the first worker is spawned or `.setupPrimary()` is called.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1515, errors.md:2426-2429

## na-11
Answer: `'ax'` works like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading and appending.
Sources: fs.md:8286-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2260

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)`. Both resolve `CAA` (certification authority authorization) records.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: 21.
Sources: url.md:388-405

## na-15
Answer: `'iso-8859-2'`. This is listed under encodings supported with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe()` may use the shared internal pool when `size` is less than or equal to half of `Buffer.poolSize`. Another passage words this as "less than `Buffer.poolSize >>> 1`". `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc()` and `allocUnsafeSlow()` never use the pool.
Sources: buffer.md:826-838, buffer.md:1502-1505, buffer.md:5479-5483

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options like `--max-old-space-size` are not supported in a Worker's `execArgv`.
Sources: worker_threads.md:1180-1189, worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because another process may change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it doesn't exist. `fs.exists()` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback is inconsistent: it receives a single boolean instead of `err`.
Sources: fs.md:2728, fs.md:2745-2758

## na-19
Answer: By default the test runner runs `os.availableParallelism() - 1` test files at once. Yes, isolation changes this: if `--experimental-test-isolation` is `'none'`, the `--test-concurrency` flag is ignored and concurrency is 1.
Sources: cli.md:2283-2286

## na-20
Answer: No. `basename` matches the suffix case-sensitively even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents never mention GraphQL or MongoDB.
Sources: none (index search for graphql/mongodb found no source)

## na-22
Answer: NOT DOCUMENTED. The documents never mention Kubernetes or PostgreSQL.
Sources: none (index search for kubernetes/postgresql found no source)

## na-23
Answer: NOT DOCUMENTED. The documents give no default value for `server.maxConnections`. They say that once the threshold is reached, connections are closed (or, in cluster mode, routed to another worker unless `dropMaxConnection` is true). Since v21.0.0, setting it to 0 drops all connections; before that, 0 meant `Infinity`.
Sources: net.md:601-621, net.md:629-631

## na-24
Answer: NOT DOCUMENTED. The documents only describe a browser-compatible `WebSocket` client (added in v22.5.0). They also show an HTTP `'upgrade'` event example that writes a raw 101 handshake and echoes the socket, and HTTP/2 Extended CONNECT (`enableConnectProtocol`) for tunneling protocols such as WebSockets. None of this is a built-in WebSocket server API.
Sources: http.md:4229-4236, http.md:706-767, http2.md:3731-3774

## na-25
Answer: NOT DOCUMENTED. The documents give no default request-body size limit for `http.createServer`. The related documented limit is on headers: `maxHeaderSize` defaults to 16384 bytes. `Content-Length` is described for limiting response body size.
Sources: http.md:3517-3559, http.md:401-435