## na-01
Answer: The default is 10 listeners for any single event. It is not a hard cap. The emitter still accepts more listeners, but it prints a trace warning to stderr saying a "possible EventEmitter memory leak" was detected. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, where `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, which must be a positive number or a `RangeError` is thrown. `setMaxListeners` takes precedence over `defaultMaxListeners`.
Sources: events.md:1156-1172, events.md:1009-1024

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: 5000 ms (5 seconds) by default (`server.keepAliveTimeout`, also the `keepAliveTimeout` option of `http.createServer`). This is how long the server waits for more incoming data after it has finished writing the last response, before it destroys the socket. New data resets the regular inactivity timeout (`server.timeout`).
Sources: http.md:1913-1925, http.md:3548-3552

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with the `--max-http-header-size` CLI option or the `maxHeaderSize` option on servers and requests. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB. The `HPE_HEADER_OVERFLOW` history also notes that the `http_parser` max header size was set to 8 KiB in v11.4.0/v10.15.0.
Sources: cli.md:1594-1606, http.md:3749-3765, http.md:3838-3841, errors.md:3287-3302

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one, and the default is 16384. Only one of `cost` and `N` may be given. It is also an error if approximately `128 * N * r > maxmem` (the default `maxmem` is 32 * 1024 * 1024).
Sources: crypto.md:5155-5168

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that requires a value was given without one.
Sources: process.md:4352-4356

## na-08
Answer: The default highWaterMark is 65536 (64 KiB). Object mode is different: there the default is 16. You can change the defaults with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3464-3481

## na-09
Answer: The default is round-robin (`SCHED_RR`): the primary process accepts connections and hands them to workers in turn. It is not the same on every OS. Windows is the exception, where the default leaves distribution to the operating system. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles without a large performance hit. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`).
Sources: cluster.md:885-896, cluster.md:90-105

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1512, errors.md:2426-2429

## na-11
Answer: `'ax'`, which is like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag (`O_EXCL`) might not work on network file systems.
Sources: fs.md:8286-8300, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2264

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It returns CAA records such as `{critical: 0, iodef: ...}` and `{critical: 128, issue: ...}`.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: Port 21. If you set the port to a scheme's default value, `port` becomes the empty string.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'`. This is listed in the table of encodings supported by default with full ICU data.
Sources: util.md:1986-1992

## na-16
Answer: `Buffer.allocUnsafe` uses the shared pool only when `size` is less than `Buffer.poolSize >>> 1`, which is half the pool size rounded down. Another passage says "less than or equal to half". `Buffer.poolSize` defaults to 8192 bytes, so the threshold is 4 KiB. `Buffer.alloc` and `Buffer.allocUnsafeSlow` never use the pool.
Sources: buffer.md:826-838, buffer.md:1502, buffer.md:867-872, buffer.md:5477-5483

## na-17
Answer: `--max-old-space-size` wins: if that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Separately, you cannot pass V8 options such as `--max-old-space-size` through the Worker's `execArgv` option.
Sources: worker_threads.md:1175-1183, worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because other processes may change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback has an inconsistent signature: it takes only one boolean and no `err`.
Sources: fs.md:2728, fs.md:2745-2758

## na-19
Answer: On the CLI, `--test-concurrency` defaults to `os.availableParallelism() - 1`. If isolation is `'none'`, the flag is ignored and concurrency is 1. In the `run()` API, the `concurrency` option defaults to `false`, meaning one file at a time; `true` means `os.availableParallelism() - 1`.
Sources: cli.md:2283-2286, test.md:1272-1279

## na-20
Answer: No. The suffix match is case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`, even though Windows treats the two names as the same file.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The terms "GraphQL" and "MongoDB" do not appear anywhere in the documentation.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The terms "Kubernetes" and "PostgreSQL" do not appear anywhere in the documentation.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs give the type (integer) and say what happens at the threshold: outside cluster mode the connection is closed, and in cluster mode it is routed to another worker unless `dropMaxConnection` is set. Since v21.0.0, a value of `0` drops all connections, where before it was treated as `Infinity`. No default value is stated.
Sources: net.md:601-621, net.md:623-631

## na-24
Answer: NOT DOCUMENTED. The docs describe only a browser-compatible `WebSocket` client (added in v22.5.0). They also show an `http` server `'upgrade'` event example that writes a "101 Web Socket Protocol Handshake" and echoes the socket, and mention HTTP/2's Extended CONNECT (`enableConnectProtocol`) for tunnelling protocols such as WebSockets. There is no WebSocket server API.
Sources: http.md:4229-4236, http.md:725-787, http2.md:3731-3742

## na-25
Answer: NOT DOCUMENTED. The docs give limits for headers (`maxHeaderSize` of 16 KiB) and `maxRequestsPerSocket`, but no default maximum size for the request body.
Sources: http.md:3517-3555, http.md:3749-3765, http.md:1882-1891