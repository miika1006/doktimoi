## na-01
Answer: 10 listeners per event by default. This is a soft limit. Node allows additional listeners but emits a `MaxListenersExceededWarning`. Use `emitter.setMaxListeners(n)` to change it, with `0` or `Infinity` allowing unlimited listeners.
Sources: events.md:1015-1024, events.md:1156-1201

## na-02
Answer: 511 pending connections by default. The operating system determines the actual queue length through its settings.
Sources: net.md:412-437

## na-03
Answer: Delays greater than 2,147,483,647 ms or less than 1 ms are reset to 1 ms. Non-integer delays are truncated to an integer.
Sources: timers.md:240-248

## na-04
Answer: 5,000 ms (5 seconds) of inactivity after the server finishes writing the last response.
Sources: http.md:3517-3577

## na-05
Answer: 16,384 bytes (16 KiB). Node.js v13.13.0 increased the default from 8 KiB to 16 KiB. It can be overridden with `--max-http-header-size` or the server's `maxHeaderSize` option.
Sources: cli.md:1594-1606, http.md:3553-3556, http.md:3757-3764

## na-06
Answer: `cost` must be a power of two greater than 1. The default is `16384`. Its alias is `N`, and only one of the two may be specified.
Sources: crypto.md:5158-5163

## na-07
Answer: Exit code `9` (Invalid Argument). This also applies when an option requiring a value is supplied without one.
Sources: process.md:4352-4361

## na-08
Answer: The default `highWaterMark` is 65,536 bytes (64 KiB) for normal streams and 16 objects in object mode.
Sources: stream.md:349-354, stream.md:3464-3468

## na-09
Answer: On all platforms except Windows, the primary process accepts connections and distributes them round-robin, with adjustments to avoid overloading workers. On Windows, workers accept connections directly from a shared listening socket.
Sources: cluster.md:98-115

## na-10
Answer: Yes. `strict` defaults to `true`, so unknown options cause an error. Set `strict: false` to allow them.
Sources: util.md:1500-1521

## na-11
Answer: `'ax'` opens a file for appending and fails if the path already exists. Use `'ax+'` if reading is also required.
Sources: fs.md:8283-8287, fs.md:8288-8302

## na-12
Answer: `0o200` (`fs.constants.S_IWUSR`).
Sources: fs.md:2254-2260

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` for the promise-based API.
Sources: dns.md:592-615, dns.md:1293-1307

## na-14
Answer: Port `21`.
Sources: url.md:388-400

## na-15
Answer: `iso-8859-2`, supported by default with full ICU data.
Sources: util.md:1986-1992

## na-16
Answer: The shared pool defaults to 8,192 bytes (8 KiB). The allocation rule specifies `size < (Buffer.poolSize >>> 1)`, meaning less than 4,096 bytes by default. A later paragraph inconsistently includes exactly half the pool size.
Sources: buffer.md:824-830, buffer.md:832-838, buffer.md:1496-1502

## na-17
Answer: The command-line flag `--max-old-space-size` overrides the Worker's `resourceLimits.maxOldGenerationSizeMb` setting.
Sources: worker_threads.md:1170-1192

## na-18
Answer: It creates a race condition because another process can change the file's state between checking and opening it. Open the file directly and handle any resulting error.
Sources: fs.md:2751-2762

## na-19
Answer: The CLI defaults to `os.availableParallelism() - 1` concurrent test files. With `--experimental-test-isolation=none`, concurrency is one and `--test-concurrency` is ignored. The programmatic `run()` API separately defaults to one file at a time.
Sources: cli.md:2283-2286, test.md:449-467, test.md:1271-1287

## na-20
Answer: No. Suffix matching is case-sensitive even on Windows, so `foo.HTML` remains `foo.HTML` when the suffix is `.html`.
Sources: path.md:100-106

## na-21
Answer: NOT DOCUMENTED. The supplied documentation contains no references to GraphQL or MongoDB.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The supplied documentation contains no references to Kubernetes or PostgreSQL.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The documentation describes what happens when `server.maxConnections` is reached and notes that explicitly setting it to `0` drops all incoming connections starting with v21.0.0, but gives no default value.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. The documentation describes a browser-compatible `WebSocket` API and demonstrates an HTTP `'upgrade'` handler with a `101` response and socket echo, but does not document a complete WebSocket server implementation.
Sources: http.md:712-767, http.md:769-808, http.md:4229-4236

## na-25
Answer: NOT DOCUMENTED. The `http.createServer()` options specify a maximum header size, buffering threshold and request timeout, but give no default maximum request body size.
Sources: http.md:3517-3577