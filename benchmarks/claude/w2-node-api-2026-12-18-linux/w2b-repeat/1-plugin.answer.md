## na-01
Answer: By default an EventEmitter prints a warning once more than 10 listeners are added for a single event. This is not a hard cap. Node still adds the extra listeners, but it writes a "possible EventEmitter memory leak" trace warning to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`; `Infinity` or `0` means no limit. You can change it for all emitters with `events.defaultMaxListeners`, which throws a `RangeError` if the value is not a positive number. A per-emitter `setMaxListeners` setting takes precedence over `defaultMaxListeners`.
Sources: events.md:1015-1024, events.md:1156-1195

## na-02
Answer: The backlog defaults to 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-430

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. If you leave `delay` out, it defaults to 1.
Sources: timers.md:234-248

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds) of inactivity after the server finishes writing the last response. Then the socket is destroyed. A value of `0` turns the keep-alive timeout off. Changing the value only affects new connections. HTTPS servers use the same 5000 ms default.
Sources: http.md:1919-1933, http.md:3540-3552, https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can set it with the `--max-http-header-size` CLI option, or per server or request with the `maxHeaderSize` option. It did change: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764, http.md:3553-3556, cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one, and it defaults to 16384. You can specify only one of `cost` and `N`. A related rule: it is an error when roughly `128 * N * r > maxmem`, and `maxmem` defaults to `32 * 1024 * 1024`.
Sources: crypto.md:5130-5168, crypto.md:5242-5246

## na-07
Answer: Exit code `9` (Invalid Argument). It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: there the default is 16 objects. `stream.getDefaultHighWaterMark(objectMode)` returns the current default.
Sources: stream.md:3464-3468, stream.md:3973-3976

## na-09
Answer: The default is round-robin: the primary process accepts connections and spreads them across the workers, with some logic to avoid overloading a worker. It is not the same on every OS, because round-robin is the default on all platforms except Windows. The other approach has the primary create the listen socket and send it to the workers, which accept connections themselves. That can leave the load very unbalanced.
Sources: cluster.md:94-113

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. A value that does not match the configured `type` also throws. With `strict: false` it does not throw.
Sources: util.md:1509-1515, errors.md:2426-2427

## na-11
Answer: `'ax'` works like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag may not work on network file systems.
Sources: fs.md:8283-8295, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner). On Windows only the write permission can be changed.
Sources: fs.md:2250-2260, fs.md:2294-2296

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. `dns.resolve` with rrtype `'CAA'` gives the same records.
Sources: dns.md:606-615, dns.md:1301-1307, dns.md:437

## na-14
Answer: Port 21. If you set the port to the scheme's default, `url.port` becomes the empty string.
Sources: url.md:381-398

## na-15
Answer: `'latin2'` is an alias of `'iso-8859-2'`. It is listed under the encodings supported by default with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the shared internal pool only when `size` is less than or equal to half of `Buffer.poolSize`; one passage puts it as smaller than `Buffer.poolSize >>> 1`. `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc()` and `Buffer.allocUnsafeSlow()` never use the pool.
Sources: buffer.md:826-838, buffer.md:1502-1505, buffer.md:5479-5483

## na-17
Answer: `--max-old-space-size` wins: when it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`. You cannot pass V8 options such as `--max-old-space-size` through the Worker's `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1175-1182

## na-18
Answer: It creates a race condition, because another process can change the file between the two calls. Open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated; use `fs.stat()` or `fs.access()` instead. Its callback is also unlike other Node callbacks, because it gets only one boolean and no error argument.
Sources: fs.md:2728-2763

## na-19
Answer: With the CLI, the default is `os.availableParallelism() - 1` test files at once; `--test-concurrency` changes it. Yes, it changes without isolation: with `--experimental-test-isolation=none` that flag is ignored and concurrency is 1. In the programmatic `run()` API, `concurrency` defaults to `false`, which means one file at a time. With `isolation: 'none'`, all test files run in the current process.
Sources: cli.md:2283-2286, test.md:1271-1297

## na-20
Answer: No. `path.basename` treats the suffix as case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB anywhere.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL anywhere.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The documents describe `server.maxConnections` as an integer threshold: without cluster mode, connections over the limit are closed. In cluster mode they go to another worker unless `server.dropMaxConnection` is `true`, and the server emits `'drop'`. No default value is given.
Sources: net.md:612-621, net.md:629-631, net.md:307-317

## na-24
Answer: NOT DOCUMENTED. The documents only mention a browser-compatible `WebSocket` implementation (added in v22.5.0, listed in the HTTP docs). They also have an example of handling the `'upgrade'` event on an `http` server that writes a 101 handshake by hand. There are no instructions for building a WebSocket server.
Sources: http.md:4229-4236, http.md:706-808

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` options list a request-header limit (`maxHeaderSize`, default 16384 bytes) and `maxRequestsPerSocket` (default 0, no limit), but no limit on request body size.
Sources: http.md:3517-3559, http.md:1882-1891