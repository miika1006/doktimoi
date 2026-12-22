## na-01
Answer: The default is 10 listeners for any single event. It is not a hard cap. Node still lets you add more listeners, but it prints a trace warning to stderr about a "possible EventEmitter memory leak". The warning is named `MaxListenersExceededWarning` and carries `emitter`, `type` and `count` properties. You can change the limit for one emitter with `emitter.setMaxListeners(n)`. You can change it for all emitters with `events.defaultMaxListeners`, which also affects emitters created before the change. `setMaxListeners` takes precedence over the default. If the value is not a positive number, a `RangeError` is thrown.
Sources: events.md:1150-1201

## na-02
Answer: The `backlog` default is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:402-423

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: 5000 ms (5 seconds) by default (`server.keepAliveTimeout` / the `keepAliveTimeout` option). A value of 0 disables the keep-alive timeout. Changing the value only affects new connections.
Sources: http.md:1919-1933, http.md:3548-3552

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with `--max-http-header-size` or with the `maxHeaderSize` option per server or request. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764, http.md:3553-3556, cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. Related limit: it is an error when approximately `128 * N * r > maxmem`, where `maxmem` defaults to 32 MiB.
Sources: crypto.md:5159-5167

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default `highWaterMark` is 65536 (64 KiB). Object mode differs: its default is 16. You can change the defaults with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3456-3481

## na-09
Answer: By default the primary process uses round-robin: it listens on the port, accepts new connections and hands them to the workers in turn. It is not the same on every OS. Round-robin (`SCHED_RR`) is the default everywhere except Windows. The other method is `SCHED_NONE`, where the primary creates the listen socket, sends it to workers, and the workers accept connections directly. You can set the policy with `cluster.schedulingPolicy` or with the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`).
Sources: cluster.md:98-109, cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1512, errors.md:2418-2429

## na-11
Answer: The `'ax'` flag: like `'a'` but it fails if the path exists. `'ax+'` does the same for reading and appending.
Sources: fs.md:8281-8297

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200`.
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve CAA records.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: Port 21.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'`. Supported encodings depend on the Node.js build configuration; this table is for builds with full ICU data.
Sources: util.md:1979-2011

## na-16
Answer: `Buffer.allocUnsafe()` uses the shared pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). `Buffer.poolSize` defaults to 8192 bytes. `Buffer.alloc()` never uses the pool. The same pool also serves `Buffer.from(array)`, `Buffer.from(string)` and `Buffer.concat()`.
Sources: buffer.md:826-838, buffer.md:1496-1502

## na-17
Answer: `--max-old-space-size` wins. If it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1175-1187

## na-18
Answer: It creates a race condition, because other processes can change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`). Its callback is unusual too: it gets one boolean instead of an `err` first argument.
Sources: fs.md:2728-2760

## na-19
Answer: By default it runs `os.availableParallelism() - 1` test files at once (set with `--test-concurrency`). Yes, it changes when isolation is off: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1. In that mode all test files run in the current process.
Sources: cli.md:2274-2286, test.md:1294-1297

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:69-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The documents give no default for `server.maxConnections`. They only say what happens when the limit is reached: outside cluster mode the connection is closed, and in cluster mode it goes to another worker unless `dropMaxConnection` is set. They also say that since v21.0.0, a value of 0 drops all incoming connections (before, 0 meant Infinity).
Sources: net.md:601-631, net.md:299-317

## na-24
Answer: NOT DOCUMENTED. The documents only list a browser-compatible `WebSocket` client (added in v22.5.0) and an HTTP `'upgrade'` event example that sends a WebSocket handshake and echoes the socket back. Neither is a full WebSocket server.
Sources: http.md:4229-4236, http.md:725-808

## na-25
Answer: NOT DOCUMENTED. `http.createServer` lists no default limit on request body size. The documented limits cover headers (`maxHeaderSize`, 16 KiB) and timeouts. The docs suggest using `Content-Length` to limit response body size.
Sources: http.md:3517-3577, http.md:401-435