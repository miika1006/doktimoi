## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because it was too often used to build hard-to-read expressions, and a language needs only one conditional control flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Structure the program so that only one goroutine at a time is responsible for a given piece of data, and coordinate with goroutines and channels. The `sync` and `sync/atomic` packages are still suitable for simple tasks such as reference counts or small-scale mutual exclusion. Large programs often use both approaches.
Sources: doc/faq.md:1287-1312; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in (one of three new built-ins in that release). On a map it deletes all elements. On a slice it does not remove elements; it sets all of them to their zero value. `reflect.Value.Clear` was added to match it.
Sources: doc/go1.21.md:38-55; doc/go1.21.md:925-946

## go-04
Answer: Not since Go 1.22. Before 1.22, a `for` loop's variables were created once and updated on each iteration, so closures shared them. In Go 1.22 each iteration creates new variables, which avoids accidental sharing. For files that require Go 1.22 or newer (through go.mod or a per-file build constraint), `vet` no longer reports these captures. On older versions you have to make a new variable per iteration yourself, for example by passing it to the closure as an argument.
Sources: doc/go1.22.md:24-40; doc/go1.22.md:133-143; doc/faq.md:1476-1494

## go-05
Answer: Starting with Go 1.25, on Linux the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this limit usually corresponds to the "CPU limit" option. The "CPU requests" option is not considered. On all OSes the runtime also updates `GOMAXPROCS` periodically when the CPU count or the cgroup limit changes. Both behaviours turn off if you set `GOMAXPROCS` manually (environment variable or `runtime.GOMAXPROCS`). You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:100-121

## go-06
Answer: In Go 1.17, benchmarks showed about 5% better performance and about 2% smaller binaries. It was enabled for Linux, macOS and Windows on 64-bit x86: `linux/amd64`, `darwin/amd64` and `windows/amd64`.
Sources: doc/go1.17.md:373-381

## go-07
Answer: Use the prefix `0b` or `0B` (for example `0b1011`), available since Go 1.13. Yes, digits can be grouped with underscores, as in `0b_1010_0110`. An underscore may go between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. A type alias can now be parameterized like a defined type. For now it can be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting will be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. You set it with the `GOMEMLIMIT` environment variable, or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and other memory the runtime manages. It works together with GOGC and is respected even when `GOGC=off`. Small limits (tens of MB or less) are less likely to be respected.
Sources: doc/go1.19.md:149-170

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on toolchain switching. The go.mod `toolchain` directive (for example `toolchain go1.21.0`) declares a suggested minimum toolchain, which may be newer than the `go` line. It only takes effect when the module is the main module and the default toolchain is older than the suggested one. If the `toolchain` line is missing, the `go` version is used as an implicit toolchain.
Sources: doc/toolchain.md:40-64; ref/mod.md:629-650; doc/go1.21.md:167-176; doc/toolchain.md:134-149

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`, and the go command uses a file named `default.pgo` in the main package's directory if one is there. `-pgo=off` turns it off. In Go 1.20, `auto` had to be chosen explicitly and only worked with a single main package.
Sources: doc/go1.21.md:180-189; doc/go1.21.md:260-268; doc/go1.20.md:141-169

## go-12
Answer: Two idle connections by default. `DB.SetMaxIdleConns` changes the limit.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the DBMS and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:5-33; doc/database/querying.md:59-62

## go-14
Answer: No. A pre-release version such as `v1.5.0-beta` is unstable and has no compatibility requirements. It is not assumed to be compatible with other versions, including `v1.5.0`. A pre-release sorts before the matching release.
Sources: ref/mod.md:130-133; ref/mod.md:4772-4778

## go-15
Answer: The allowed keywords are `module`, `go`, `require`, `replace`, `exclude` and `retract`. The reference also documents a separate `toolchain` directive.
Sources: ref/mod.md:397-401; ref/mod.md:629-650

## go-16
Answer: If the first proxy finds no module (requests fail with 404 or 410), the go command tries the next entry in the `GOPROXY` list, and reports an error if no entries are left. If modules are found but none contains the package, it reports an error. With comma separators it falls back only on 404/410; with a pipe (`|`) it falls back on any error. The default `GOPROXY` is `https://proxy.golang.org,direct`.
Sources: ref/mod.md:303-332; doc/go1.15.md:102-111; ref/mod.md:3713-3740

## go-17
Answer: 5 MiB. The amount scanned is 8 + 1 + 1 = 10 MiB, and 50% of that is 5 MiB, using Target heap = Live heap + (Live heap + GC roots) × GOGC/100. Yes, the root set counts, but only as of Go 1.18. Before that, only the live heap was counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz=FuzzTestName`. The flag takes a regex that must match a single fuzz test. By default, the package's other tests run before fuzzing starts. Fuzzing can run indefinitely unless it finds an error, so you decide how long it runs. Plain `go test` runs the fuzz test only as a unit test on its seed corpus. Fuzz tests must be in `*_test.go` files.
Sources: doc/security/fuzz/index.md:74-89; doc/security/fuzz/index.md:43; doc/tutorial/fuzz.md:293-302

## go-20
Answer: NOT DOCUMENTED. Neither Django nor Rails appears anywhere in the documents.
Sources: none

## go-21
Answer: NOT DOCUMENTED. Neither Terraform nor Ansible appears anywhere in the documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents don't cover training machine learning models or running blockchain nodes; the search found no relevant passages.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains how GOGC works, says it is set with the `GOGC` environment variable or `SetGCPercent`, and uses GOGC=100 as an example, but it never states the default value.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents describe `proxy.golang.org` as the default `GOPROXY` and explain how proxies are used, but give no count of modules served.
Sources: ref/mod.md:3713-3740; ref/mod.md:3868-3873; doc/go1.15.md:102-111