I found answers to 19 of the 24 questions. Five aren't in the documents: go-20, go-21, go-22, go-23 (the default value of GOGC) and go-24.

## go-01
Answer: No. Go has no ternary operator (`?:`). Use an if-else statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build impenetrably complex expressions. The if-else form is longer but clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." For example, structure the program so that only one goroutine at a time is responsible for a particular piece of data, and coordinate through goroutines and channels. The `sync` and `sync/atomic` packages suit simple tasks such as incrementing reference counts or small-scale mutual exclusion. Large concurrent programs are likely to use both approaches.
Sources: doc/faq.md:1287-1312; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. The same release added `reflect.Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:38, doc/go1.21.md:46-50; doc/go1.21.md:925-938

## go-04
Answer: No, not since Go 1.22. Before 1.22, a for loop's variables were created once and updated on each iteration, so closures shared them. In Go 1.22, each iteration creates new variables, which avoids accidental sharing bugs. For files that require Go 1.22 or newer (through go.mod or a build constraint), `vet` no longer reports these captures. Under the old rules, the fix was to pass the variable to the closure as an argument.
Sources: doc/go1.22.md:26-32; doc/go1.22.md:133-143; doc/faq.md:1481-1494

## go-05
Answer: This applies from Go 1.25. On Linux, the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the limit. In Kubernetes this limit generally corresponds to the "CPU limit" option. The "CPU requests" option is ignored. On all operating systems, the runtime also updates GOMAXPROCS periodically if the CPU count or cgroup limit changes. Both behaviours are turned off if you set GOMAXPROCS yourself (environment variable or `runtime.GOMAXPROCS`). You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:100-121

## go-06
Answer: In Go 1.17, benchmarks showed performance improvements of about 5% and binaries about 2% smaller. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`). Separately, Go 1.19 added register-based argument passing on `riscv64`, with typical improvements of 10% or more.
Sources: doc/go1.17.md:371-381; doc/go1.19.md:64-67

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011` (added in Go 1.13). Yes, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24, which lets a type alias be parameterized like a defined type. For now it can be turned off with `GOEXPERIMENT=noaliastypeparams`, but the `aliastypeparams` setting will be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. Set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`. Small limits (tens of MB or less) are less likely to be respected; limits of hundreds of MB or more are stable and production-ready.
Sources: doc/go1.19.md:149-170

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which enables toolchain switching. The form `<name>+auto` (for example `go1.21.3+auto`) sets the default toolchain to start from. In go.mod, the `go` line gives the minimum required Go version, and the `toolchain` line gives the toolchain dependency; `GOTOOLCHAIN` can override both.
Sources: doc/toolchain.md:40-64

## go-11
Answer: Yes, from Go 1.21, `-pgo` defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it for profile-guided optimization. `-pgo=off` turns it off. In Go 1.20, PGO was a preview, and `-pgo=auto` required a single main package on the command line.
Sources: doc/go1.21.md:180-189; doc/go1.21.md:260-268; doc/go1.20.md:141-169

## go-12
Answer: Two. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database system and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:5-33; doc/database/querying.md:59-62

## go-14
Answer: No. A version with a pre-release suffix (such as `-beta.2`) is considered unstable and has no compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: ref/mod.md:130-133; doc/modules/version-numbers.md:73-76

## go-15
Answer: The lexical section lists `module`, `go`, `require`, `replace`, `exclude` and `retract`. The grammar in the same reference also includes `tool` and `ignore` directives.
Sources: ref/mod.md:397-398; ref/mod.md:471-485

## go-16
Answer: The go command tries the proxies in `GOPROXY` in order. If a proxy URL is followed by a comma, it moves to the next source only after a 404 (Not Found) or 410 (Gone) response; any other error stops the lookup. If the URL is followed by a pipe (`|`), it moves on after any error, including timeouts.
Sources: ref/mod.md:2888-2906; ref/mod.md:4464-4482

## go-17
Answer: 5 MiB. The formula is target heap = live heap + (live heap + GC roots) × GOGC/100, so (8+1+1) × 50% = 5 MiB. Yes, the root set (stacks and globals) counts, but only as of Go 1.18; before that only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init`. The tutorial runs `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. Since Go 1.18, `go test` also accepts `-fuzztime` and `-fuzzminimizetime`, and `go clean -fuzzcache` clears the fuzz cache.
Sources: doc/security/fuzz/index.md:181-186; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. The documents say nothing about deploying Go services with Django or Ruby on Rails.
Sources: none (search for "Django Rails deploy" found no matching source)

## go-21
Answer: NOT DOCUMENTED. Terraform, Ansible and infrastructure provisioning don't appear in any document.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents don't cover machine learning, and "blockchain" appears in no source.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide says GOGC can be set with the `GOGC` environment variable or `SetGCPercent`, that `GOGC=off` turns the GC off, and it gives examples at values of 50, 100 and 200. It never says which value is the default.
Sources: doc/gc-guide.html:extracted-lines:93-107, doc/gc-guide.html:extracted-lines:109-119

## go-24
Answer: NOT DOCUMENTED. The documents say the go command uses the Go module mirror (proxy.golang.org) for public modules by default, but they give no count of modules served.
Sources: ref/mod.md:3507-3516; doc/go1.13.md:23-30