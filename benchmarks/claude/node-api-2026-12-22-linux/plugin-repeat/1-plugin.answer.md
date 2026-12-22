## na-01
Answer: By default you can register up to 10 listeners for a single event. It is not a hard cap. The EventEmitter still accepts more listeners, but it prints a trace warning to stderr saying a "possible EventEmitter memory leak" was detected. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. If that value is not a positive number, a `RangeError` is thrown.
Sources: events.md:1156-1161, events.md:1168-1172

## na-02
Answer: The default `backlog` is 511 (not 512). The actual queue length is decided by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds). That is how long the server waits for more incoming data after it finishes writing the last response before it destroys the socket. A value of 0 turns off the keep-alive timeout. Changing the value only affects new connections.
Sources: http.md:1919-1933, http.md:3540-3553

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with the `--max-http-header-size` CLI option, or with the `maxHeaderSize` option for individual servers and requests. It did change: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3757-3764, http.md:3553-3556, cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You may set only one of `cost` and `N`. There is a related limit: it is an error when roughly `128 * N * r > maxmem` (the default `maxmem` is 32 MiB).
Sources: crypto.md:5155-5168

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 (objects). You can change these defaults with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3464-3468, stream.md:3478-3481

## na-09
Answer: The default is round-robin: the primary process accepts new connections and spreads them across the workers, with some logic to avoid overloading one worker. It is not the same on every OS: round-robin is the default everywhere except Windows. The other approach is for the primary to create the listen socket and send it to the workers, which then accept connections directly. In practice that approach tends to spread the load very unevenly.
Sources: cluster.md:98-115

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument that is not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. If you set `strict: false`, it does not throw.
Sources: util.md:1509-1512, errors.md:2426-2429

## na-11
Answer: `'ax'` is like `'a'` (append) but fails if the path exists. `'ax+'` does the same for read and append. The exclusive flag may not work on network file systems.
Sources: fs.md:8283-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve CAA records.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: 21.
Sources: url.md:388-405

## na-15
Answer: `'iso-8859-2'`. `latin2` is one of its aliases in the list of encodings supported with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the pre-allocated pool only when `size` is less than `Buffer.poolSize >>> 1`, which is half the pool size rounded down. The same pool also serves `Buffer.from(array)`, `Buffer.from(string)` and `Buffer.concat()`. `Buffer.alloc()` never uses the pool. `Buffer.poolSize` defaults to 8192 bytes, and you can change it.
Sources: buffer.md:826-838, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. You also cannot pass `--max-old-space-size` through the Worker's `execArgv`, because V8 options are not supported there.
Sources: worker_threads.md:1148-1152, worker_threads.md:1175-1185

## na-18
Answer: It creates a race condition, because other processes may change the file between the two calls. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists()` is also deprecated; the docs say to use `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2728, fs.md:2754-2758

## na-19
Answer: It depends on how you run the tests:
- **CLI:** `--test-concurrency` defaults to `os.availableParallelism() - 1`. If `--experimental-test-isolation` is set to `'none'`, the flag is ignored and concurrency is 1.
- **`run()` API:** `concurrency` defaults to `false`, which means one file at a time. `true` means `os.availableParallelism() - 1`. With `isolation: 'none'`, all files run in the current process.
Sources: cli.md:2274-2286, test.md:1272-1300

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs say only that it is an integer: at the threshold, connections are closed (or, in cluster mode, routed to another worker). Since v21.0.0 a value of 0 drops all connections; before that, 0 was treated as Infinity.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. The docs describe only a browser-compatible `WebSocket` client and an example of handling the HTTP `'upgrade'` event with `http.createServer`. They do not describe a built-in WebSocket server.
Sources: http.md:4229-4236, http.md:769-808

## na-25
Answer: NOT DOCUMENTED. The docs list limits for header size (`maxHeaderSize`, 16 KiB) and response header count (`maxHeadersCount`, 2000), but no default limit on request body size.
Sources: http.md:3517-3560, http.md:1070-1074