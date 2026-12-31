## go-01
Answer: No. Go has no ternary operator (`?:`). Use an `if-else` statement to assign the appropriate value.
Sources: doc/faq.md:1524-1540

## go-02
Answer: Do not communicate by sharing memory. Instead, share memory by communicating. Prefer channels so only one goroutine accesses a value at a time.
Sources: doc/faq.md:1306-1306, doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 introduced `clear`. It deletes all elements from a map and sets every element of a slice to its zero value.
Sources: doc/go1.21.md:36-38, doc/go1.21.md:46-66

## go-04
Answer: Since Go 1.22, each iteration creates fresh variables declared by the loop. Previously, closures shared those variables unless you explicitly created a copy or passed the value as an argument.
Sources: doc/go1.22.md:26-47, doc/faq.md:1481-1518

## go-05
Answer: Since Go 1.25, on Linux, the runtime defaults to the lower of the available logical CPU count and the cgroup CPU bandwidth limit. Kubernetes CPU limits are considered, but CPU requests are ignored. The runtime periodically updates the value unless manually overridden or disabled through `GODEBUG`.
Sources: doc/go1.25.md:104-118

## go-06
Answer: Go 1.17 benchmarks showed approximately 5% faster performance. The convention was initially enabled on 64-bit x86 Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-382

## go-07
Answer: Use `0b` or `0B`. Since Go 1.13, underscores may separate digits or appear between the prefix and first digit, as in `0b_1010_0110`.
Sources: doc/go1.13.md:34-44, doc/go1.13.md:54-62

## go-08
Answer: Go 1.24. The feature could temporarily be disabled with `GOEXPERIMENT=noaliastypeparams` in that release.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. Set it with `GOMEMLIMIT` or `runtime/debug.SetMemoryLimit`. It applies even when `GOGC=off`.
Sources: doc/go1.19.md:151-162

## go-10
Answer: `GOTOOLCHAIN` defaults to `auto`. The `toolchain` directive suggests a minimum toolchain, which may be newer than the mandatory minimum specified by `go`.
Sources: doc/toolchain.md:47-60, doc/go1.21.md:167-176

## go-11
Answer: Since Go 1.21, the default is `-pgo=auto`. The go command automatically enables PGO when it finds `default.pgo` in the main package directory. Earlier versions defaulted to `-pgo=off`.
Sources: doc/pgo.md:55-71, doc/go1.21.md:260-268

## go-12
Answer: Two idle connections by default. Change the limit using `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders vary by database system and driver. For example, PostgreSQL’s `pq` driver uses `$1` instead of `?`.
Sources: doc/database/querying.md:59-62, doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release suffix such as `-beta` makes the version unstable and exempt from compatibility requirements.
Sources: ref/mod.md:130-133

## go-15
Answer: The lexical reference lists `module`, `go`, `require`, `replace`, `exclude` and `retract`. The documentation also specifies `toolchain`, `godebug`, `tool` and `ignore` directives.
Sources: ref/mod.md:397-398, ref/mod.md:469-492, ref/mod.md:654-677, ref/mod.md:756-782, doc/go1.21.md:167-176, doc/go1.24.md:33-38

## go-16
Answer: If no modules are found, the go command tries the next `GOPROXY` entry and reports an error if none remain. If modules are found but none contain the package, it reports an error. Comma-separated proxies allow fallback on HTTP 404 or 410 only, while pipe-separated proxies allow fallback on any error.
Sources: ref/mod.md:301-327, ref/mod.md:4467-4483

## go-17
Answer: 5 MiB of new memory. Since Go 1.18, GOGC includes the root set, so the calculation is `(8 + 1 + 1) × 50% = 5 MiB`. Earlier versions counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:99-103

## go-18
Answer: `go mod init example/hello`
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`, replacing the placeholder with your fuzz test name. Fuzzing runs indefinitely by default. Use `-fuzztime` to limit its duration or iteration count.
Sources: doc/security/fuzz/index.md:181-199, doc/tutorial/fuzz.md:304-306

## go-20
Answer: NOT DOCUMENTED. The documentation discusses deployment-related memory considerations but provides no instructions for deploying a Go service with Django or Ruby on Rails.
Sources: doc/gc-guide.html:extracted-lines:203-203, doc/jsonv2-migration.md:248-255

## go-21
Answer: NOT DOCUMENTED. The supplied documentation contains no references to provisioning infrastructure with Terraform or Ansible.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documentation provides general Go learning resources but no instructions for training machine learning models or running blockchain nodes.
Sources: doc/index.html:extracted-lines:269-273, doc/tutorial/workspaces.md:269-279, doc/go1.23.md:340-341

## go-23
Answer: NOT DOCUMENTED. The GC guide illustrates GOGC values of 50, 100 and 200 but does not identify a default value in the retrieved passages.
Sources: doc/gc-guide.html:extracted-lines:93-127, doc/gc-guide.html:extracted-lines:527-535

## go-24
Answer: NOT DOCUMENTED. The documentation identifies `proxy.golang.org` as the Google-operated public module proxy and explains its fallback behavior without giving a module count.
Sources: ref/mod.md:3875-3887, doc/modules/managing-dependencies.md:560-568