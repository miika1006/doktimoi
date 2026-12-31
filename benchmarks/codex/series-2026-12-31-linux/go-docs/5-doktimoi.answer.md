## go-01
Answer: No. Go has no ternary operator (`?:`). Use `if cond { n = a } else { n = b }` instead.
Sources: doc/faq.md:1524-1540

## go-02
Answer: Share memory by communicating. Pass values through channels so that only one goroutine accesses a particular value at a time. Mutexes may still be appropriate for simple tasks.
Sources: doc/faq.md:1283-1312, doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 introduced `clear`, which deletes all elements from a map and sets every element of a slice to its zero value.
Sources: doc/go1.21.md:36-38, doc/go1.21.md:46-66

## go-04
Answer: Since Go 1.22, loop variables declared by the loop are created anew for each iteration. Previously, closures shared the variable unless you explicitly created a per-iteration copy or passed its value as an argument.
Sources: doc/faq.md:1446-1454, doc/faq.md:1481-1518

## go-05
Answer: Starting in Go 1.25, Linux defaults `GOMAXPROCS` to the lower of the available logical CPU count and the cgroup CPU bandwidth limit, if present. Kubernetes CPU limits count, but CPU requests are ignored. The runtime periodically updates the value unless manually configured or disabled.
Sources: doc/go1.25.md:104-118

## go-06
Answer: Go 1.17 benchmarks showed approximately 5% better performance. The register-based calling convention was initially enabled on 64-bit x86 Linux (`linux/amd64`), macOS (`darwin/amd64`), and Windows (`windows/amd64`).
Sources: doc/go1.17.md:371-382

## go-07
Answer: Use `0b` or `0B`. Underscores may separate digits or appear between the prefix and the first digit, as in `0b_1010_0110`.
Sources: doc/go1.13.md:34-44, doc/go1.13.md:54-62

## go-08
Answer: Go 1.24. Generic type aliases may be parameterized like defined types.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. Set it with the `GOMEMLIMIT` environment variable or `runtime/debug.SetMemoryLimit`.
Sources: doc/go1.19.md:150-166

## go-10
Answer: `GOTOOLCHAIN` defaults to `auto`. The `toolchain` directive suggests a minimum toolchain, which may be newer than the mandatory minimum specified by `go`.
Sources: doc/toolchain.md:47-60, doc/go1.21.md:167-176, ref/mod.md:629-650

## go-11
Answer: Yes, since Go 1.21, `-pgo=auto` is the default. The `go` command automatically enables PGO when it finds `default.pgo` in the binary's main package directory. Earlier versions defaulted to `-pgo=off`.
Sources: doc/pgo.md:55-71, doc/go1.21.md:260-268

## go-12
Answer: Two idle connections by default. Change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders vary by database system and driver. For example, the PostgreSQL `pq` driver requires `$1` instead of `?`.
Sources: doc/database/querying.md:59-62

## go-14
Answer: No. A beta pre-release is considered unstable and carries no backward-compatibility guarantee, even with its corresponding final release.
Sources: ref/mod.md:130-133

## go-15
Answer: The lexical reference lists `module`, `go`, `require`, `replace`, `exclude`, and `retract`. The documentation also explicitly supports `toolchain`, `godebug`, `tool`, and `ignore`.
Sources: ref/mod.md:397-398, ref/mod.md:474-507, ref/mod.md:629-685, doc/go1.24.md:28-53, doc/go1.25.md:25-51

## go-16
Answer: If no candidate modules are found, the `go` command tries the next `GOPROXY` entry and reports an error if none remain. With comma-separated proxies, fallback occurs on HTTP 404 or 410. If modules are found but none contain the package, it reports an error.
Sources: ref/mod.md:303-335, ref/mod.md:3726-3729

## go-17
Answer: 5 MiB of new memory. The calculation is `(8 + 1 + 1) × 50% = 5 MiB`. The root set has counted since Go 1.18. Earlier versions counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:99-103

## go-18
Answer: Run `go mod init example/hello` in the tutorial's `hello` directory.
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`, replacing the placeholder with your fuzz test's name. Fuzzing runs indefinitely by default. Use `-fuzztime` to limit its duration or iteration count.
Sources: doc/security/fuzz/index.md:181-199, doc/tutorial/fuzz.md:304-306

## go-20
Answer: NOT DOCUMENTED. The documentation discusses deploying web services into containers with fixed memory limits but provides no Django or Ruby on Rails deployment instructions.
Sources: doc/gc-guide.html:extracted-lines:185-201

## go-21
Answer: NOT DOCUMENTED. The FAQ identifies Docker and Kubernetes as cloud infrastructure projects written in Go but gives no Terraform or Ansible provisioning instructions.
Sources: doc/faq.md:202-219

## go-22
Answer: NOT DOCUMENTED. The documentation provides no instructions for training a machine learning model or running a blockchain node in Go.
Sources: doc/security/threat-model.md:1-5, doc/faq.md:2048-2057, doc/go1.18.md:1177-1189, doc/go1.23.md:340-341

## go-23
Answer: NOT DOCUMENTED. The GC guide uses `GOGC=100` in examples and explains how to configure it, but does not identify a default value.
Sources: doc/gc-guide.html:extracted-lines:93-119, doc/gc-guide.html:extracted-lines:527-565

## go-24
Answer: NOT DOCUMENTED. The documentation identifies `proxy.golang.org` as a public Google-run module mirror but gives no count of the modules it serves.
Sources: doc/modules/managing-dependencies.md:550-553, doc/modules/publishing.md:25-83, ref/mod.md:3680-3709