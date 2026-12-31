## na-01
Answer: 10 listeners per event by default. Adding more is allowed but triggers a possible memory leak warning on stderr. The threshold is configurable using `emitter.setMaxListeners()` or `events.defaultMaxListeners`.
Sources: events.md:1156-1172

## na-02
Answer: 511 pending connections by default. The operating system determines the actual queue length.
Sources: net.md:420-423

## na-03
Answer: Delays greater than 2,147,483,647 ms or less than 1 ms are reset to 1 ms. Non-integer delays are truncated to integers.
Sources: timers.md:235-243

## na-04
Answer: 5,000 ms (5 seconds) after finishing the last response. Setting `server.keepAliveTimeout` to `0` disables this timeout.
Sources: http.md:1913-1933

## na-05
Answer: 16 KiB (16,384 bytes). The default increased from 8 KiB to 16 KiB in Node.js v13.13.0. It can be overridden using `--max-http-header-size` or `maxHeaderSize`.
Sources: cli.md:1594-1606, http.md:3553-3556

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than 1. The default is 16,384. Specify only one of `cost` and `N`. An error occurs when approximately `128 * N * r > maxmem`.
Sources: crypto.md:5159-5167

## na-07
Answer: Exit status `9` (Invalid Argument). This also applies when an option requiring a value is supplied without one.
Sources: process.md:4354-4355

## na-08
Answer: 65,536 bytes (64 KiB) by default, or 16 objects in object mode. `highWaterMark` is a backpressure threshold, not a strict memory limit.
Sources: stream.md:349-354, stream.md:378-381, stream.md:3456-3468

## na-09
Answer: By default, the primary process distributes connections among workers using round-robin scheduling (`SCHED_RR`), with adjustments to avoid overloading workers. Windows instead leaves distribution to the operating system (`SCHED_NONE`).
Sources: cluster.md:98-109, cluster.md:885-892

## na-10
Answer: Yes. `strict` defaults to `true`, so unknown options throw an error. Set `strict: false` to allow them.
Sources: util.md:1509-1512

## na-11
Answer: `'ax'` opens for appending and fails if the path already exists. Use `'ax+'` if reading is also required.
Sources: fs.md:8286-8294

## na-12
Answer: `0o200` (`fs.constants.S_IWUSR`).
Sources: fs.md:2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)` or its promise-based equivalent, `dnsPromises.resolveCaa(hostname)`.
Sources: dns.md:592-613, dns.md:1293-1305

## na-14
Answer: Port `21`. The URL's `port` property is an empty string when the default port is used.
Sources: url.md:383-393

## na-15
Answer: `iso-8859-2`, supported by default with full ICU data.
Sources: util.md:1980-1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the shared pool for allocations smaller than `Buffer.poolSize >>> 1`, or 4 KiB with the default 8,192-byte pool. The documentation is inconsistent at exactly half the pool size, also describing `Buffer.allocUnsafe(size).fill(fill)` as pooling sizes less than or equal to half.
Sources: buffer.md:826-838, buffer.md:867-871, buffer.md:1496-1505

## na-17
Answer: `--max-old-space-size` overrides the Worker's `resourceLimits.maxOldGenerationSizeMb` setting.
Sources: worker_threads.md:1180-1182

## na-18
Answer: It creates a race condition because another process can change the file between the existence check and the open operation. Open the file directly and handle any resulting error.
Sources: fs.md:2754-2758

## na-19
Answer: The CLI defaults to `os.availableParallelism() - 1` concurrent test files. With isolation set to `'none'`, concurrency is one and `--test-concurrency` is ignored. The programmatic `run()` API separately defaults to one file at a time.
Sources: cli.md:2274-2286, test.md:447-464, test.md:1271-1279

## na-20
Answer: No. Suffix matching is case-sensitive even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. The documentation describes sending JSON POST requests with `http.request()` and establishing TCP connections with `net.createConnection()`, but provides no GraphQL or MongoDB instructions.
Sources: http.md:3880-3904, net.md:1511-1529

## na-22
Answer: NOT DOCUMENTED. The documentation describes SQLite database access and generic TCP connections, but provides no Kubernetes deployment or PostgreSQL instructions.
Sources: sqlite.md:1-25, net.md:1511-1529

## na-23
Answer: NOT DOCUMENTED. The documentation describes what happens when `server.maxConnections` is reached and states that setting it to `0` drops all incoming connections since v21.0.0, whereas previously `0` meant `Infinity`.
Sources: net.md:601-622

## na-24
Answer: NOT DOCUMENTED. The documentation describes a browser-compatible `WebSocket` API and the HTTP server's `'upgrade'` event, but does not explain how to implement a WebSocket server.
Sources: globals.md:1150-1168, http.md:1637-1661, http.md:4229-4236

## na-25
Answer: NOT DOCUMENTED. The documentation explains that HTTP requests are streamed without buffering the entire request and specifies a default header size limit and request timeout, but gives no default maximum request body size.
Sources: http.md:12-16, http.md:30-33, http.md:3553-3563