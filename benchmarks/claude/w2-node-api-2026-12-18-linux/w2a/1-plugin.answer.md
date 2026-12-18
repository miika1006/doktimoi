## na-01
Answer: The default is 10 listeners per event. It is not a hard cap. If you add more, Node still accepts them but prints a "possible EventEmitter memory leak" trace warning to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`; `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, which throws a `RangeError` if the value is not a positive number. `setMaxListeners` takes precedence over `defaultMaxListeners`.
Sources: events.md:1015-1024, events.md:1150-1189

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:409-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are cut down to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: 5000 ms (5 seconds), set by `server.keepAliveTimeout` or the `keepAliveTimeout` option. A value of 0 turns the keep-alive timeout off. Changing it only affects new connections.
Sources: http.md:1913-1933, http.md:3548-3552

## na-05
Answer: 16 KiB (16384 bytes). You can change it with `--max-http-header-size`, or per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606, http.md:3749-3764, http.md:3838-3841

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You can set only one of `cost` or `N`. It is an error when roughly `128 * N * r > maxmem`; `maxmem` defaults to 32 MiB.
Sources: crypto.md:5130-5172

## na-07
Answer: Exit code 9 (Invalid Argument). It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: 65536 bytes (64 KiB) by default. Object mode streams use 16 objects instead. The default was raised in v22.0.0. You can query or change the default with `stream.getDefaultHighWaterMark()` and `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3952-3981, stream.md:3464-3481

## na-09
Answer: By default it uses round-robin: the primary process accepts connections and hands them to the workers in turn. It is not the same on every OS: round-robin is the default on all platforms except Windows. The other method has the primary create the listen socket and send it to workers, which then accept connections directly. In practice that method can be very unbalanced.
Sources: cluster.md:98-115

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and then an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1515, errors.md:2426-2427

## na-11
Answer: `'ax'`, which is like `'a'` but fails if the path exists. `'ax+'` does the same with reading and appending. The exclusive flag (`O_EXCL`) might not work on network file systems.
Sources: fs.md:8289-8294, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve CAA records.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: 21. If you set the port to the scheme's default, `port` becomes an empty string.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'`, as listed in the table of encodings supported with full ICU data.
Sources: util.md:1988-1991

## na-16
Answer: The pool is used when `size` is less than or equal to half of `Buffer.poolSize`. The `allocUnsafe` section words it as "less than `Buffer.poolSize >>> 1`". `Buffer.poolSize` defaults to 8192 bytes, and you can change it. `Buffer.alloc()` and `allocUnsafeSlow()` never use the pool.
Sources: buffer.md:826-838, buffer.md:5479-5483, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins: if that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1175-1182

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated, and its callback takes a single boolean instead of the usual error-first arguments.
Sources: fs.md:2728-2760

## na-19
Answer: The default is `os.availableParallelism() - 1` test files at once (configurable with `--test-concurrency`). Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1.
Sources: cli.md:2283-2286

## na-20
Answer: No. `basename` compares the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`. This holds even though Windows treats file names as case-insensitive.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB.
Sources: none (searched the docs index for graphql and mongodb; no matches)

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL.
Sources: none (searched the docs index for kubernetes and postgresql; no matches)

## na-23
Answer: NOT DOCUMENTED. The docs describe what happens when connections reach the threshold: Node closes the connection, or in cluster mode routes it to another worker unless `dropMaxConnection` is set. They also say that since v21.0.0 a value of `0` drops all connections instead of meaning `Infinity`. They give no default value.
Sources: net.md:601-621, net.md:629-631

## na-24
Answer: NOT DOCUMENTED. The docs only cover a browser-compatible `WebSocket` client and an example that answers an HTTP `'upgrade'` event with a hand-written 101 handshake and echoes the socket. They also mention HTTP/2 Extended CONNECT (`enableConnectProtocol`) as a way to bootstrap protocols such as WebSockets. None of these is a built-in WebSocket server API.
Sources: http.md:4229-4236, http.md:706-808, http2.md:3729-3774

## na-25
Answer: NOT DOCUMENTED. The docs give limits on headers (`maxHeaderSize`, 16 KiB) and on requests per socket (`maxRequestsPerSocket`, default 0 = no limit), but no default limit on request body size.
Sources: http.md:3757-3764, http.md:1882-1891, http.md:3478-3552