## na-01
Answer: By default, up to 10 listeners can be registered for any single event. This is not a hard cap. If you add more, the `EventEmitter` still accepts them but prints a "possible EventEmitter memory leak" warning to stderr, named `MaxListenersExceededWarning`. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. `setMaxListeners` takes precedence over `defaultMaxListeners`, and a value that is not a positive number throws a `RangeError`.
Sources: events.md:1150-1201, process.md:672-693

## na-02
Answer: The backlog defaults to 511 (not 512). The OS decides the actual queue length through settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:402-447

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:222-249

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds) of inactivity after the last response is written, after which the socket is destroyed. A value of 0 disables the keep-alive timeout. Changing the value affects only new connections. HTTPS servers use the same 5000 ms default.
Sources: http.md:1913-1933, https.md:225-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with `--max-http-header-size`, or for a single server or client request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default rose from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606, http.md:3749-3764, http.md:3517-3577

## na-06
Answer: `cost` (alias `N`; specify only one of the two) must be a power of two greater than one. The default is 16384. A related rule: it is an error when approximately `128 * N * r > maxmem`, where `maxmem` defaults to 32 MiB.
Sources: crypto.md:5155-5168, crypto.md:5223-5245

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4323-4363

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects.
Sources: stream.md:3456-3468, stream.md:3952-3960, stream.md:3597-3600

## na-09
Answer: The default is round-robin. The primary process accepts connections and distributes them across the workers, with some built-in logic to avoid overloading a worker. It is not the same on every OS: round-robin is the default on all platforms except Windows. The other approach is that the primary creates the listen socket and workers accept connections directly. In theory that performs best, but in practice the load tends to be very unbalanced.
Sources: cluster.md:90-114

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and then an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false`, unknown options do not throw.
Sources: util.md:1494-1533, errors.md:2418-2429

## na-11
Answer: `'ax'`, which works like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag might not work with network file systems.
Sources: fs.md:8281-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200`.
Sources: fs.md:2248-2262

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve CAA records.
Sources: dns.md:592-615, dns.md:1293-1307

## na-14
Answer: 21.
Sources: url.md:370-395

## na-15
Answer: `'iso-8859-2'`. This is listed in the table of encodings supported with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: The pool is used only when the size is less than `Buffer.poolSize >>> 1`, which is half the pool size and 4 KiB with the default. `Buffer.poolSize` defaults to 8192 bytes, and the value can be modified. The same pool is used by `Buffer.from(array)`, `Buffer.from(string)` and `Buffer.concat()`. `Buffer.alloc()` never uses it.
Sources: buffer.md:766-838, buffer.md:840-870, buffer.md:1496-1505

## na-17
Answer: `--max-old-space-size` wins: if that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1135-1192

## na-18
Answer: It creates a race condition, because another process may change the file's state between the check and the open. Instead, open, read or write the file directly and handle the error if it does not exist. The docs also deprecate `fs.exists` and note that its callback parameters are inconsistent with other Node.js callbacks.
Sources: fs.md:2711-2784

## na-19
Answer: With the CLI (`--test-concurrency`), the default is `os.availableParallelism() - 1` test files at once. Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1. In the programmatic `run()` API, `concurrency` defaults to `false`, which runs one file at a time.
Sources: cli.md:2274-2286, test.md:1271-1300

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:69-109

## na-21
Answer: NOT DOCUMENTED. Neither "GraphQL" nor "MongoDB" appears anywhere in the documentation.
Sources: none (searching the whole corpus found no matches)

## na-22
Answer: NOT DOCUMENTED. Neither "Kubernetes" nor "PostgreSQL" appears anywhere in the documentation.
Sources: none (searching the whole corpus found no matches)

## na-23
Answer: NOT DOCUMENTED. The docs describe only what happens when the `server.maxConnections` threshold is reached: outside cluster mode the connection is closed; in cluster mode it is routed to another worker by default, or dropped if `dropMaxConnection` is `true`. No default value is given.
Sources: net.md:601-631, net.md:299-317

## na-24
Answer: NOT DOCUMENTED. The docs mention only a "browser-compatible implementation of `WebSocket`" (added in v22.5.0) and an example that answers an HTTP `'upgrade'` event with a raw 101 handshake. They do not describe a built-in WebSocket server.
Sources: http.md:4229-4237, http.md:706-767, http.md:1702-1711

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` options include `maxHeaderSize` (default 16 KiB) and `requestTimeout` (default 300000 ms) but no request body size limit.
Sources: http.md:3517-3577, http.md:395-435