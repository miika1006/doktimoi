## na-01
Answer: By default, an EventEmitter prints a warning once more than 10 listeners are added for a single event. This is not a hard cap. Node still lets you add more listeners, but it writes a "possible EventEmitter memory leak" trace warning to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, where `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, which throws a `RangeError` if the value is not a positive number. `setMaxListeners` on an instance takes precedence over `defaultMaxListeners`.
Sources: events.md:1015-1024, events.md:1150-1189

## na-02
Answer: The default backlog is 511 (not 512). The actual queue length is set by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:409-426

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: The default `keepAliveTimeout` is 5000 ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:3548-3552, https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). It changed in v13.13.0, when the default rose from 8 KiB to 16 KiB. You can configure it with the `--max-http-header-size` CLI option, or override it per server or request with the `maxHeaderSize` option.
Sources: cli.md:1594-1606, http.md:3757-3764, http.md:3553-3556

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one, and the default is 16384. You may specify only one of `cost` and `N`. There is also a memory check: it is an error when approximately `128 * N * r > maxmem`, and the default `maxmem` is 32 * 1024 * 1024.
Sources: crypto.md:5130-5172, crypto.md:5242-5247

## na-07
Answer: Exit code 9 (Invalid Argument). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode is different: it defaults to 16 objects.
Sources: stream.md:3464-3468, stream.md:3973-3978

## na-09
Answer: The default is round-robin: the primary process accepts connections and hands them out to workers in turn, with some logic to avoid overloading a worker. It is not the same on every OS, because round-robin is the default on all platforms except Windows. The other approach is that the primary creates the listen socket and sends it to workers, which then accept connections directly. That approach is faster in theory, but in practice connections are often spread very unevenly.
Sources: cluster.md:98-115

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Strict mode also throws when an argument does not match its configured `type`. With `strict: false`, unknown options do not throw. `allowPositionals` defaults to `false` when strict is on, and `true` otherwise.
Sources: util.md:1494-1515, errors.md:2426-2429

## na-11
Answer: `'ax'`, which is like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive `x` flag (`O_EXCL`) may not work on network file systems.
Sources: fs.md:8286-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`. The promise version is `dnsPromises.resolveCaa(hostname)`. Both were added in v15.0.0 and v14.17.0.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: Port 21.
Sources: url.md:388-397

## na-15
Answer: `'iso-8859-2'`. This is listed under the encodings supported with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: The documents describe the condition in two slightly different ways:
- The `allocUnsafe` section says the pool is used only when `size` is less than `Buffer.poolSize >>> 1`, which is half the pool size, rounded down.
- A later passage in the same section says `allocUnsafe(size).fill(fill)` uses the pool when `size` is less than or equal to half of `Buffer.poolSize`.

`Buffer.alloc()` never uses the pool. `Buffer.poolSize` defaults to 8192 bytes, and you can change it.
Sources: buffer.md:826-838, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1175-1189

## na-18
Answer: Checking first creates a race condition, because another process can change the file between the check and the open, read or write. The documents recommend opening, reading or writing the file directly and handling the error if it does not exist. `fs.exists()` is also deprecated, and its callback is unusual because it takes only a boolean instead of an `err` first argument. The documents recommend `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2728-2782

## na-19
Answer: The default is `os.availableParallelism() - 1` test files at once, and you can set it with `--test-concurrency`. Yes, it changes: if `--experimental-test-isolation` is set to `'none'`, that flag is ignored and concurrency is 1.
Sources: cli.md:2274-2286

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, even though Windows file names usually are not. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documentation does not mention GraphQL or MongoDB at all.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Kubernetes and PostgreSQL do not appear in the documentation; "deploy" only comes up in Corepack's offline workflow (preparing a deploy image) and in HTTP timeout advice about servers deployed without a reverse proxy.
Sources: corepack.md:92-100, http.md:1839-1849

## na-23
Answer: NOT DOCUMENTED. The documents give the type as an integer and describe what happens at the threshold, but give no default:
- Outside cluster mode, the connection is closed.
- In cluster mode, it is routed to another worker, unless `dropMaxConnection` is `true`.
- Since v21.0.0, setting it to `0` drops all incoming connections. Before that, `0` was treated as `Infinity`.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The documentation describes only a browser-compatible `WebSocket` (added in v22.5.0) and an HTTP `'upgrade'` event example that writes a raw handshake. It gives no built-in way to create a WebSocket server.
Sources: http.md:4229-4236, http.md:706-808

## na-25
Answer: NOT DOCUMENTED. The documents give no default body-size limit for `http.createServer`. The related limits they do document are:
- `maxHeaderSize`: 16 KiB
- `requestTimeout`: 300000 ms
- `headersTimeout`: 60000 ms
- `maxRequestsPerSocket`: 0 (no limit)
Sources: http.md:3517-3568, http.md:1882-1891