## na-01
Answer: By default an event can have up to 10 listeners. It is not a hard cap. If you add more, Node still accepts them but prints a "possible EventEmitter memory leak" trace warning to stderr (a `MaxListenersExceededWarning`). You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. If that value is not a positive number, a `RangeError` is thrown.
Sources: events.md:1156-1161, events.md:1168-1182, events.md:1194-1201

## na-02
Answer: The default `backlog` is 511 (not 512). The OS decides the real queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-430

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: `keepAliveTimeout` defaults to 5000 ms. That is how long the server waits for more incoming data after it has finished writing the last response, before it destroys the socket.
Sources: http.md:3545-3552

## na-05
Answer: The default is 16 KiB (16384 bytes). You can configure it with `--max-http-header-size` or override it per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3757-3764, cli.md:1594-1606, http.md:3837-3841

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You may specify only one of `cost` or `N`.
Sources: crypto.md:5242-5249, crypto.md:5159-5160

## na-07
Answer: Exit code `9` (Invalid Argument). It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode is different: there the default is 16 (objects). This applies to both Readable and Writable streams.
Sources: stream.md:3464-3468, stream.md:3973-3976, stream.md:3597-3600

## na-09
Answer: The default is round-robin (`SCHED_RR`) on all operating systems except Windows. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles effectively without a large performance cost. The other policy, `SCHED_NONE`, leaves distribution to the OS. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). It is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1494-1529, errors.md:2426-2427

## na-11
Answer: `'ax'`: like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag might not work on network file systems.
Sources: fs.md:8283-8293, fs.md:8336-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner). On Windows, only the write permission can be changed.
Sources: fs.md:2250-2260, fs.md:2294-2296

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It is the shorthand for `rrtype` `'CAA'`.
Sources: dns.md:606-615, dns.md:1301-1307, dns.md:437

## na-14
Answer: 21. If you set the port to the protocol's default, `url.port` becomes `''`.
Sources: url.md:381-398

## na-15
Answer: `'iso-8859-2'`. This is listed in the table of encodings supported by default with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe()` may use the shared pool when `size` is less than or equal to half of `Buffer.poolSize`. One passage states this as `size < Buffer.poolSize >>> 1`, i.e. strictly less than half. `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc()` and `allocUnsafeSlow()` never use the pool.
Sources: buffer.md:826-838, buffer.md:1502-1505, buffer.md:5479-5483

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options like `--max-old-space-size` are not supported in the Worker's own `execArgv`.
Sources: worker_threads.md:1175-1182, worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because another process may change the file between the check and the open. The recommended approach is to open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated: use `fs.stat()` or `fs.access()`. Its callback also breaks the usual Node error-first pattern.
Sources: fs.md:2728-2766

## na-19
Answer: With the CLI (`--test-concurrency`), the default is `os.availableParallelism() - 1`. Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1. In the programmatic `run()` API, `concurrency` defaults to `false` (one file at a time), and `true` means `os.availableParallelism() - 1`.
Sources: cli.md:2283-2286, test.md:1271-1297

## na-20
Answer: No. `basename` compares the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB.
Sources: none (searched the whole index; no matches)

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes deployment or PostgreSQL.
Sources: none (searched the whole index; no matches)

## na-23
Answer: NOT DOCUMENTED. The documents give the type ({integer}) and what happens when the limit is reached (the connection is closed, or in cluster mode routed to another worker unless `dropMaxConnection` is set). They also note that since v21.0.0 a value of 0 drops all connections. No default value is stated.
Sources: net.md:601-621, net.md:307-317

## na-24
Answer: NOT DOCUMENTED. The documents describe only a browser-compatible `WebSocket` client (added in v22.5.0). The closest thing to a server is an `http` example that handles the `'upgrade'` event by writing a 101 handshake and echoing the raw socket; it is not a full WebSocket server.
Sources: http.md:4229-4236, http.md:725, http.md:769-808

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` options list timeouts (for example `requestTimeout` 300000 ms, `headersTimeout` 60000 ms) and header limits, but no default limit on request body size.
Sources: http.md:3517-3571, http.md:1882-1891