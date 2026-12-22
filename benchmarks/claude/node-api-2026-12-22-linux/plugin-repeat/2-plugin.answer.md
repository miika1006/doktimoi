## na-01
Answer: By default an EventEmitter prints a warning once more than 10 listeners are added for a single event. This is not a hard limit. More listeners are still allowed, but Node writes a trace warning to stderr about a "possible EventEmitter memory leak" (`MaxListenersExceededWarning`). You can change the limit for one emitter with `emitter.setMaxListeners(n)`, where `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, which must be a positive number or a `RangeError` is thrown. `setMaxListeners` takes precedence over `defaultMaxListeners`.
Sources: events.md:1015-1024, events.md:1156-1201

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket. A value of `0` disables the keep-alive timeout. Changing the value only affects new connections.
Sources: http.md:1919-1933, https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can configure it with `--max-http-header-size` or override it per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3757-3764, http.md:3553-3559, cli.md:1606

## na-06
Answer: `cost` must be a power of two greater than one. The default is 16384.
Sources: crypto.md:5242-5244 (same text in crypto.md:5159-5160 under `crypto.scrypt`)

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was specified, or an option that needs a value was given without one.
Sources: process.md:4352-4363

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects.
Sources: stream.md:3464-3468, stream.md:3973-3981

## na-09
Answer: By default the primary process accepts connections and hands them to workers round-robin, with some logic to avoid overloading a worker. It is not the same on every OS: round-robin is the default on all platforms except Windows. The other approach is that the primary creates the listen socket and sends it to workers, which then accept connections directly. In theory that is faster, but in practice the load is often very unbalanced.
Sources: cluster.md:98-115

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode `parseArgs` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION` when it sees an argument not configured in `options`. It also throws when a value doesn't match the configured `type`. Setting `strict: false` turns this off.
Sources: util.md:1509-1512, errors.md:2426-2429

## na-11
Answer: `'ax'` is like `'a'` (append) but fails if the path exists. `'ax+'` is the same for reading and appending. The exclusive `x` flag (`O_EXCL`) might not work on network file systems.
Sources: fs.md:8283-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve CAA records.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: 21. When the port is an empty string, the "ftp" scheme uses port 21.
Sources: url.md:388-405

## na-15
Answer: `'iso-8859-2'`. `'latin2'` is one of its aliases, and it is supported by default with full ICU data.
Sources: util.md:1988-1991

## na-16
Answer: `Buffer.allocUnsafe(size)` uses the internal pool when `size` is less than or equal to half of `Buffer.poolSize`. `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc` never uses the pool.
Sources: buffer.md:832-838, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Separately, V8 options like `--max-old-space-size` are not supported in a Worker's `execArgv`.
Sources: worker_threads.md:1175-1185, worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because other processes may change the file between the check and the open, read or write call. Open, read or write the file directly and handle the error if it doesn't exist. `fs.exists` is also deprecated; the docs say to use `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2728, fs.md:2754-2782

## na-19
Answer: By default the test runner CLI runs `os.availableParallelism() - 1` test files at once. Yes, isolation changes this: if `--experimental-test-isolation` is `'none'`, the `--test-concurrency` flag is ignored and concurrency is 1. The default isolation is `'process'`, which runs each file in its own child process.
Sources: cli.md:2283-2286, test.md:1294-1297

## na-20
Answer: No. `basename` matches the suffix case-sensitively even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents don't mention GraphQL or MongoDB.
Sources: none (searched the whole index, no matches)

## na-22
Answer: NOT DOCUMENTED. The documents don't mention Kubernetes or PostgreSQL.
Sources: none (searched the whole index, no matches)

## na-23
Answer: NOT DOCUMENTED. The docs give no default value. They do say that when the threshold is reached, the connection is closed (outside cluster mode) or routed to another worker (in cluster mode, unless `dropMaxConnection` is set). Since v21.0.0, setting it to `0` drops all incoming connections; before that, `0` was treated as `Infinity`.
Sources: net.md:612-621, net.md:629-631

## na-24
Answer: NOT DOCUMENTED. The docs only describe a browser-compatible `WebSocket` client (added v22.5.0). The closest server-side material is an `http` example where the server listens for the `'upgrade'` event, writes a raw `101 Web Socket Protocol Handshake` response and echoes the socket. That example is not a full WebSocket server.
Sources: http.md:4236, http.md:712-808

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` options don't list a default request body size limit. The related limits documented are `maxHeaderSize` (16 KiB) and `server.maxRequestsPerSocket` (default 0, meaning no limit).
Sources: http.md:3517-3559, http.md:1882-1891