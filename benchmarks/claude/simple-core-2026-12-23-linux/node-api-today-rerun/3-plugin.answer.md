## na-01
Answer: By default, up to 10 listeners can be registered for a single event. It is not a hard cap. The emitter still accepts more listeners, but it prints a trace warning to stderr about a "possible EventEmitter memory leak". The warning's name is `MaxListenersExceededWarning`, and it has `emitter`, `type` and `count` properties. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, which takes precedence. You can change it for all emitters with `events.defaultMaxListeners`, which also affects emitters created earlier and throws a `RangeError` if the value is not a positive number.
Sources: events.md:1150-1201

## na-02
Answer: The default `backlog` is 511 (not 512). The actual queue length is decided by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:402-423

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1 ms.
Sources: timers.md:234-248

## na-04
Answer: 5000 ms (5 seconds). This is the default for `server.keepAliveTimeout` and the `keepAliveTimeout` option of `http.createServer`. It is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:1913-1919, http.md:3545-3552, https.md:225-231

## na-05
Answer: The default is 16 KiB (16384 bytes). You can set it with `--max-http-header-size` or override it per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764, cli.md:1594-1606, http.md:3838-3841

## na-06
Answer: `cost` must be a power of two greater than one. The default is 16384.
Sources: crypto.md:5155-5160, crypto.md:5242-5244

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects. You can change the defaults with `stream.setDefaultHighWaterMark(objectMode, value)`.
Sources: stream.md:3456-3481

## na-09
Answer: The default is round-robin (`SCHED_RR`) on all operating systems except Windows, so it is not the same everywhere. Windows will switch to `SCHED_RR` once libuv can distribute IOCP handles without a large performance cost. The other option is `SCHED_NONE`, which leaves distribution to the OS. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is effectively frozen once the first worker is spawned or `.setupPrimary()` is called, whichever comes first.
Sources: cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Strict mode also throws when an argument does not match its configured `type`. Setting `strict: false` turns these errors off.
Sources: util.md:1509-1512, errors.md:2418-2429

## na-11
Answer: `'ax'` works like `'a'` (append, creating the file if needed) but fails if the path exists. `'ax+'` is the same for reading and appending.
Sources: fs.md:8286-8295

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner). On Windows only the write permission can be changed, and owner, group and others are not distinguished.
Sources: fs.md:2254-2257, fs.md:2294-2296

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or the promise version `dnsPromises.resolveCaa(hostname)`. Both resolve `CAA` records into an array of objects such as `{critical: 0, iodef: ...}` or `{critical: 128, issue: ...}`.
Sources: dns.md:592-615, dns.md:1293-1307

## na-14
Answer: Port 21. If you set the port to the scheme's default, `url.port` becomes `''`.
Sources: url.md:370-401

## na-15
Answer: `'iso-8859-2'`. It is listed under the encodings supported by default with full ICU data.
Sources: util.md:1986-1990

## na-16
Answer: The pool is used by `Buffer.allocUnsafe()` (and also `Buffer.from(array)`, `Buffer.from(string)` and `Buffer.concat()`) only when `size` is less than `Buffer.poolSize >>> 1`, which is half the pool size rounded down. The same page words it slightly differently in another place: `Buffer.allocUnsafe(size).fill(fill)` uses the pool when `size` is less than or equal to half of `Buffer.poolSize`. `Buffer.alloc()` never uses the pool. `Buffer.poolSize` defaults to 8192 bytes.
Sources: buffer.md:826-838, buffer.md:1496-1502

## na-17
Answer: The command-line `--max-old-space-size` wins. It overrides `resourceLimits.maxOldGenerationSizeMb`. Separately, V8 options such as `--max-old-space-size` are not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1175-1189

## na-18
Answer: It creates a race condition, because another process may change the file between the check and the `open`/`readFile`/`writeFile` call. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated in favour of `fs.stat()` or `fs.access()`.
Sources: fs.md:2711-2728, fs.md:2754-2758

## na-19
Answer: By default it runs `os.availableParallelism() - 1` test files at once. You can set this with `--test-concurrency`. Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1.
Sources: cli.md:2274-2286

## na-20
Answer: No. `basename` compares the suffix case-sensitively even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:69-109

## na-21
Answer: NOT DOCUMENTED. Neither GraphQL nor MongoDB appears anywhere in the documentation.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Neither Kubernetes nor PostgreSQL appears anywhere in the documentation.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The documents do not give a default value. They say that once connections reach `server.maxConnections`, Node closes the connection (or routes it to another worker in cluster mode unless `dropMaxConnection` is `true`), and that since v21.0.0 a value of `0` drops all connections instead of meaning Infinity.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The built-in `WebSocket` is described only as a browser-compatible implementation (added in v22.5.0), not as a server. The only related material is an `http` example that handles the `'upgrade'` event by writing a 101 handshake by hand and echoing the socket; it does not implement a WebSocket server.
Sources: http.md:4229-4236, http.md:706-808

## na-25
Answer: NOT DOCUMENTED. No default request-body size limit is given. The documents only cover limits on header size (`maxHeaderSize`, 16 KiB) and say to set `Content-Length` to limit a response body's size.
Sources: http.md:401-435, http.md:3749-3764, http.md:3517-3552