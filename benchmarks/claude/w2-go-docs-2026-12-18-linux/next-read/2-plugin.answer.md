Here are the answers. Four questions aren't answered by the documents: go-20, go-21, go-22 and go-24. For go-23, the documents use GOGC=100 in examples but never say it is the default.

## go-01
Answer: No. Go has no ternary operator (`?:`). Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build unreadable expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Use goroutines and channels, for example so that only one goroutine at a time is responsible for a given piece of data. The `sync` and `sync/atomic` packages are fine for simple tasks such as reference counts or small-scale mutual exclusion. Large concurrent programs are likely to use both approaches.
Sources: doc/faq.md:1287-1312; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map and zeroes all elements of a slice. The matching `reflect` method, `Value.Clear`, was added in the same release.
Sources: doc/go1.21.md:38, 46-50; doc/go1.21.md:925-946

## go-04
Answer: Not since Go 1.22. Each loop iteration now creates new variables, which prevents accidental sharing. Before that, the variables were created once and updated on each iteration. This applies to files that require Go 1.22 or newer (through go.mod or a build constraint), and for those files `vet` no longer reports captures of loop variables. With the old behaviour, the fix was to create a new variable per iteration, for example by passing `v` as an argument to the closure.
Sources: doc/go1.22.md:26-32; doc/go1.22.md:133-143; doc/faq.md:1481-1494

## go-05
Answer: Starting with Go 1.25 on Linux, the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the limit. In Kubernetes this generally corresponds to the "CPU limit" option. The "CPU requests" option is not considered.
- On all operating systems, the runtime also periodically updates `GOMAXPROCS` when the CPU count or the cgroup limit changes.
- Both behaviours are turned off if you set `GOMAXPROCS` yourself (environment variable or `runtime.GOMAXPROCS`).
- They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:100-121

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed about 5% better performance and about 2% smaller binaries. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:373-381

## go-07
Answer: Use the prefix `0b` or `0B` (for example `0b1011`); this arrived in Go 1.13. Yes, digits can be grouped with underscores, as in `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. A type alias can now be parameterized like a defined type. In 1.24 you could still disable this with `GOEXPERIMENT=noaliastypeparams`, but that setting is due to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. You set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`.
- It works together with `GOGC` and is respected even when `GOGC=off`.
- Very small limits (tens of MB or less) are less likely to be respected.
Sources: doc/go1.19.md:149-170

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on toolchain switching. The form `<name>+auto` sets the starting default instead. The `toolchain` line in go.mod suggests a toolchain, and together with the `go` line it sets the module's toolchain requirements.
Sources: doc/toolchain.md:40-64

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`, so if a file named `default.pgo` is in the main package's directory, the go command uses it. `-pgo=off` turns PGO off. In Go 1.20, PGO was a preview and `auto` only worked when a single main package was given.
Sources: doc/go1.21.md:180-189; doc/go1.21.md:260-268; doc/go1.20.md:141-169

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database system and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:23-25; doc/database/querying.md:58-62

## go-14
Answer: No. A pre-release such as `vx.x.x-beta.2` carries no stability guarantees. Versions with a pre-release suffix (or major version 0) are unstable and not bound by compatibility rules. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:70-78; ref/mod.md:130-133

## go-15
Answer: The lexical section lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. The grammar in the same reference also includes `tool` and `ignore` directives.
Sources: ref/mod.md:397-398; ref/mod.md:471-485

## go-16
Answer: For each entry in `GOPROXY`, the go command asks for the latest version of every module path that could provide the package (every prefix of the package path). If no modules are found, it tries the next entry; if no entries are left, it reports an error. If modules are found but none contains the package, it reports an error rather than moving on.

How it falls back after an error depends on the separator after the URL:
- **Comma:** moves on only after a 404 or 410 response.
- **Pipe (`|`):** moves on after any error, including timeouts.
Sources: ref/mod.md:303-328; ref/mod.md:2883-2906

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (live heap plus GC roots). Yes, the root set counts, as of Go 1.18. Before that, GOGC counted only the live heap. The formula is: target heap = live heap + (live heap + GC roots) × GOGC / 100.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init`. In the "Create a Go module" tutorial the command is `go mod init example.com/greetings`, and the caller module later uses `go mod init example.com/hello`.
Sources: doc/tutorial/create-module.html:extracted-lines:24-65; doc/tutorial/call-module-code.html:extracted-lines:1-32

## go-19
Answer: Run `go test -fuzz=FuzzTestName`. The `-fuzz` value is a regex that must match a single fuzz test.
- By default, all other tests in the package run before fuzzing starts.
- Fuzzing runs until a failing input is found or you cancel it (e.g. Ctrl^C).
- Plain `go test`, without `-fuzz`, only runs the seed corpus as a unit test.
- Run fuzzing on a platform with coverage instrumentation (AMD64 or ARM64).
Sources: doc/security/fuzz/index.md:72-100; doc/tutorial/fuzz.md:293-302

## go-20
Answer: NOT DOCUMENTED. The documents never mention Django or Ruby on Rails; nearby search hits were about deployment only in other senses, such as JSON v2 migration rollouts and memory-limit advice.
Sources: doc/jsonv2-migration.md:248-255; doc/gc-guide.html:extracted-lines:203-209

## go-21
Answer: NOT DOCUMENTED. Neither Terraform nor Ansible appears anywhere in the indexed documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. "Blockchain" appears nowhere in the documents, and the search found no machine-learning guidance.
Sources: doc/faq.md:2048-2057; doc/index.html:extracted-lines:273-277

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC, uses GOGC=100 in its examples, and says it can be set with the `GOGC` variable, `SetGCPercent`, or turned off with `GOGC=off`. It never states a default value.
Sources: doc/gc-guide.html:extracted-lines:93-107; doc/gc-guide.html:extracted-lines:109-119

## go-24
Answer: NOT DOCUMENTED. The documents say the go command downloads public modules from the Go module mirror proxy.golang.org by default, but give no count of modules served.
Sources: ref/mod.md:3507-3516; doc/modules/managing-dependencies.md:550-553; doc/go1.13.md:23-30