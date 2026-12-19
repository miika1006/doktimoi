## na-01
Answer: By default an `EventEmitter` prints a warning once more than 10 listeners are added for a single event. This is not a hard cap. Node still adds the extra listeners, but writes a "possible EventEmitter memory leak" trace warning to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, where `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, which must be a positive number or a `RangeError` is thrown. A `setMaxListeners()` value on an emitter takes precedence over `defaultMaxListeners`.
Sources: events.md:1018-1022, events.md:1150-1172

## na-02
Answer: The default `backlog` is 511 (not 512). The OS decides the actual length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer.
Sources: timers.md:242-243, timers.md:275-276

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds) of inactivity after the last response is written, after which the socket is destroyed. New incoming data resets the regular `server.timeout`. A value of 0 turns the keep-alive timeout off. Changing the value only affects new connections. You can also set it with the `keepAliveTimeout` option of `createServer`.
Sources: http.md:1913-1933, http.md:3548-3551

## na-05
Answer: The default is 16 KiB (16384 bytes). It changed in v13.13.0, when the default was raised from 8 KiB to 16 KiB. You can configure it with `--max-http-header-size`, or override it for each server or request with the `maxHeaderSize` option.
Sources: http.md:3749-3764, http.md:3553-3556, cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You may specify only one of `cost` and `N`.
Sources: crypto.md:5159-5163, crypto.md:5243-5247

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default `highWaterMark` is 65536 (64 KiB). Object mode streams differ: their default is 16 objects.
Sources: stream.md:3467-3468, stream.md:3600, stream.md:3976

## na-09
Answer: The default is round-robin (`SCHED_RR`): the primary process accepts connections and spreads them across workers. It is not the same on every OS. Windows is the exception and uses `SCHED_NONE`, where the OS distributes connections. Windows will change to `SCHED_RR` once libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or with the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`).
Sources: cluster.md:98-105, cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, which throws an error for unknown arguments or for arguments that don't match the configured `type`. With `strict: false` it does not throw. `allowPositionals` defaults to `false` when `strict` is `true`, and to `true` otherwise.
Sources: util.md:1509-1515

## na-11
Answer: `'ax'` works like `'a'` (append) but fails if the path exists. `'ax+'` does the same for read and append.
Sources: fs.md:8289-8294

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)`. These resolve `CAA` records. Calling `resolve()` with rrtype `'CAA'` gives the same records.
Sources: dns.md:437, dns.md:592-611, dns.md:1293-1303

## na-14
Answer: 21. If you set the port to a scheme's default port, `port` becomes an empty string.
Sources: url.md:383-393

## na-15
Answer: `'iso-8859-2'`.
Sources: util.md:1991

## na-16
Answer: `Buffer.allocUnsafe()` may use the shared pool when `size` is less than or equal to half of `Buffer.poolSize`. One passage words this as "less than `Buffer.poolSize >>> 1`". `Buffer.poolSize` defaults to 8192 bytes, so the threshold is 4 KiB. `Buffer.alloc()` and `Buffer.allocUnsafeSlow()` never use the pool.
Sources: buffer.md:826-838, buffer.md:868, buffer.md:1496-1504, buffer.md:5479-5483

## na-17
Answer: `--max-old-space-size` wins. If it is set on the command line, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1175-1182

## na-18
Answer: Checking first creates a race condition, because another process may change the file's state between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it isn't available.
Sources: fs.md:2754-2757, fs.md:4363-4366

## na-19
Answer: With process isolation, the default is `os.availableParallelism() - 1` test files running at once in child processes. You can change this with `--test-concurrency`. If isolation is `'none'`, that flag is ignored and concurrency is one: all files are imported into the runner process and the top-level tests run one at a time.
Sources: cli.md:2274-2286, test.md:449-463

## na-20
Answer: No. `basename` treats the extension as case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`, even though Windows usually treats file names case-insensitively.
Sources: path.md:95-105

## na-21
Answer: NOT DOCUMENTED. The documents don't mention GraphQL or MongoDB clients in any built-in module.
Sources: grep across all docs (GraphQL, MongoDB); http.md, net.md checked

## na-22
Answer: NOT DOCUMENTED. The documents don't cover deploying to Kubernetes or a built-in PostgreSQL client. The only built-in database module in the corpus is `node:sqlite`.
Sources: grep across all docs (Kubernetes, PostgreSQL); sqlite.md (exists, SQLite only)

## na-23
Answer: NOT DOCUMENTED. The documents define `server.maxConnections` as an integer threshold but don't give a default. When the threshold is reached, the connection is closed, or in cluster mode routed to another worker unless `dropMaxConnection` is `true`. Since v21.0.0, setting it to 0 drops all connections; before that, 0 meant `Infinity`.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The built-in `WebSocket` global is a browser-compatible client. For servers, the documents only describe the low-level `http.Server` `'upgrade'` event, which gives you the request, the raw socket and the head buffer for handling protocol upgrades yourself. They give no WebSocket server API.
Sources: globals.md:1150-1168, http.md:4229-4236, http.md:1637-1662

## na-25
Answer: NOT DOCUMENTED. The documents give no default limit on request body size. The only related default is the HTTP header size limit, which is 16 KiB (`maxHeaderSize` / `--max-http-header-size`).
Sources: http.md:3548-3556, http.md:3749-3764; grep across all docs ("body size", "maxBodySize")