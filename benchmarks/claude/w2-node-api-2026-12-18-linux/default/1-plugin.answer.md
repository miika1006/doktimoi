## na-01
Answer: By default an `EventEmitter` prints a warning once more than 10 listeners are added for a single event. That is not a hard cap. Node still adds the extra listeners, but it writes a "possible EventEmitter memory leak" trace warning (`MaxListenersExceededWarning`) to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, where `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, which must be a positive number or a `RangeError` is thrown. `setMaxListeners` takes precedence over `defaultMaxListeners`.
Sources: events.md:1015-1024, events.md:1156-1201

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:409-430

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are cut down to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: 5000 ms (5 seconds) by default (`server.keepAliveTimeout` / the `keepAliveTimeout` option). A value of 0 turns the keep-alive timeout off. Changing the value only affects new connections.
Sources: http.md:1919-1933, http.md:3548-3552, https.md:231-233

## na-05
Answer: 16 KiB (16384 bytes). You can change it with `--max-http-header-size` or with the `maxHeaderSize` option on servers and client requests. It did change: v13.13.0 raised the default from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606, http.md:3757-3764, http.md:3838-3841

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You may give only one of `cost` and `N`. It is also an error when roughly `128 * N * r > maxmem`, where `maxmem` defaults to 32 MiB.
Sources: crypto.md:5155-5167, crypto.md:5242-5248

## na-07
Answer: Exit code 9 (Invalid Argument). It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects.
Sources: stream.md:3464-3468, stream.md:3973-3981

## na-09
Answer: The default is round-robin: the primary process accepts connections and spreads them across the workers. It is not the same on every OS, because round-robin is the default on all platforms except Windows. The other method is that the primary creates the listen socket and sends it to the workers, which accept connections directly. In practice that method can be very unbalanced.
Sources: cluster.md:94-114

## na-10
Answer: Yes, by default. `strict` defaults to `true`, so an unknown argument (or one that does not match its configured `type`) throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1494-1533, errors.md:2426-2429

## na-11
Answer: `'ax'` is like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading and appending.
Sources: fs.md:8283-8296

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2250-2264

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)`. It resolves CAA records, returned as an array such as `{critical, issue|iodef}`.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: 21.
Sources: url.md:381-398

## na-15
Answer: `'iso-8859-2'` (with full ICU data).
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe(size)` uses the pre-allocated internal pool only when `size` is less than `Buffer.poolSize >>> 1`, i.e. half the pool size rounded down. The pool is `Buffer.poolSize`, which defaults to 8192 bytes and can be changed. In contrast, `Buffer.alloc(size, fill)` never uses the pool.
Sources: buffer.md:826-838, buffer.md:1502-1505

## na-17
Answer: The `--max-old-space-size` command-line argument wins: it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options such as `--max-old-space-size` are not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1175-1189

## na-18
Answer: It creates a race condition: another process may change the file between the check and the open/read/write. Instead, open, read or write the file directly and handle the error if it doesn't exist. `fs.exists()` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback takes only a boolean, unlike other Node callbacks.
Sources: fs.md:2728-2760

## na-19
Answer: In the CLI (`--test-concurrency`), concurrency defaults to `os.availableParallelism() - 1` test files. If `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1. In the programmatic `run()` API, `concurrency` defaults to `false`, which runs one file at a time; `true` means `os.availableParallelism() - 1`. Isolation defaults to `'process'`.
Sources: cli.md:2283-2286, test.md:1271-1297

## na-20
Answer: No. `basename` compares the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documentation doesn't mention GraphQL or MongoDB at all.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documentation doesn't mention Kubernetes deployment or PostgreSQL at all.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The `server.maxConnections` section gives no default. It only says that at the threshold Node closes the connection, or in cluster mode routes it to another worker by default (unless `server.dropMaxConnection` is `true`).
Sources: net.md:612-621

## na-24
Answer: NOT DOCUMENTED. The documentation only describes `WebSocket` as "a browser-compatible implementation" (a client), and mentions upgraded WebSocket sockets in `closeAllConnections`. It gives no built-in WebSocket server API.
Sources: http.md:4236, http.md:1708-1712

## na-25
Answer: NOT DOCUMENTED. The documentation gives no default request body size limit for `http.createServer`. The related limits it documents are `maxHeaderSize` (16 KiB), `maxHeadersCount` (2000) and `maxRequestsPerSocket` (0, no limit).
Sources: http.md:3517-3552, http.md:3757-3764, http.md:1072-1074, http.md:1882-1891