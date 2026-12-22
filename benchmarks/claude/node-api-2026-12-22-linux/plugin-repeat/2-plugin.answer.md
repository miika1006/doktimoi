## na-01
Answer: The default is 10 listeners for any single event. It is not a hard cap: Node still lets you add more listeners, but it prints a trace warning to stderr about a "possible EventEmitter memory leak". You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. That second change affects every EventEmitter, including ones created before the change, but `setMaxListeners` takes precedence over it. Setting `defaultMaxListeners` to anything other than a positive number throws a `RangeError`.
Sources: events.md:1150-1172

## na-02
Answer: The default backlog is 511 (not 512). The actual queue length is decided by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:402-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: The default `keepAliveTimeout` is 5000 ms. This is how long the server waits for more incoming data after it has finished writing the last response before it destroys the socket.
Sources: http.md:3545-3552

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with `--max-http-header-size`, and servers and client requests can override it with the `maxHeaderSize` option. Yes, it changed: v13.13.0 raised the default from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606; http.md:3749-3764; http.md:3838-3841

## na-06
Answer: `cost` must be a power of two greater than one. The default is 16384.
Sources: crypto.md:5159-5160 (crypto.scrypt); crypto.md:5242-5244 (scryptSync)

## na-07
Answer: Exit code 9 (Invalid Argument). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects. You can change both defaults with `stream.setDefaultHighWaterMark(objectMode, value)`.
Sources: stream.md:3456-3481

## na-09
Answer: By default it uses round-robin (`SCHED_RR`) on every OS except Windows, where distribution is left to the operating system (`SCHED_NONE`). Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles without a large performance hit. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). It is effectively frozen once the first worker is spawned or `.setupPrimary()` is called, whichever comes first.
Sources: cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that case an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false`, no error is thrown.
Sources: util.md:1509-1515; errors.md:2418-2429

## na-11
Answer: `'ax'` works like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive `x` flag (`O_EXCL`) might not work on network file systems.
Sources: fs.md:8281-8297; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200`.
Sources: fs.md:2248-2264

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve CAA records.
Sources: dns.md:592-615; dns.md:1293-1307

## na-14
Answer: Port 21.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'`. This table lists the encodings supported by default with full ICU data, and different Node build configurations support different sets of encodings.
Sources: util.md:1979-1990

## na-16
Answer: The default `Buffer.poolSize` is 8192 bytes, and the value can be modified. `Buffer.allocUnsafe` takes memory from the pool only for small sizes, but the docs word the threshold two ways:
- "less than `Buffer.poolSize >>> 1`", described as 4 KiB with the default pool size (buffer.md:826-830 and 855-865);
- "less than or equal to half `Buffer.poolSize`" (buffer.md:832-838).

`Buffer.alloc` never uses the pool.
Sources: buffer.md:826-838; buffer.md:855-865; buffer.md:1496-1505

## na-17
Answer: `--max-old-space-size` wins: when that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note also that V8 options such as `--max-old-space-size` are not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1148-1151; worker_threads.md:1175-1185

## na-18
Answer: It creates a race condition, because other processes may change the file's state between the check and the open. Instead, open, read or write the file directly and handle the error if the file does not exist. `fs.exists` is also deprecated; the docs say to use `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2711-2728; fs.md:2754-2758

## na-19
Answer: By default, concurrency is `os.availableParallelism() - 1`. Yes, it changes: if `--experimental-test-isolation` is `'none'`, the `--test-concurrency` flag is ignored and concurrency is 1. In that mode all test files run in the current process.
Sources: cli.md:2274-2286; test.md:1294-1297

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:69-105

## na-21
Answer: NOT DOCUMENTED. GraphQL and MongoDB do not appear anywhere in the documents.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Kubernetes and PostgreSQL do not appear anywhere in the documents.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs give no default value. They only say that once the threshold is reached, the connection is closed (or, in cluster mode, routed to another worker by default), and that since v21.0.0 setting it to 0 drops all incoming connections (previously 0 meant Infinity).
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. The docs only describe a browser-compatible `WebSocket` client (added in v22.5.0). They also mention that HTTP/2's Extended CONNECT protocol (`enableConnectProtocol`) can bootstrap tunnels for protocols such as WebSockets. No built-in way to create a WebSocket server is described.
Sources: http.md:4229-4236; http2.md:3729-3742

## na-25
Answer: NOT DOCUMENTED. No default request body size limit for `http.createServer` is described. The closest text says to set the `Content-Length` header to limit the response body size.
Sources: http.md:3478-3552; http.md:401-435