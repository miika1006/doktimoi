Answers for all 24 questions are below. Five of them aren't covered by the documents: go-20, go-21, go-22, go-23 and go-24.

## go-01
Answer: No. Go has no ternary operator (`?:`). Use an if/else statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build very hard-to-read expressions. The if-else form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." Use goroutines and channels, and structure the program so that only one goroutine at a time is responsible for a given piece of data. The low-level `sync` and `sync/atomic` packages are good for simple tasks, such as incrementing reference counts or small-scale mutual exclusion. Large concurrent programs are likely to use both approaches.
Sources: doc/faq.md:1287-1312; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map; on a slice it does not remove anything but sets every element to its zero value. The matching new `reflect.Value.Clear` method does the same thing.
Sources: doc/go1.21.md:36-55; doc/go1.21.md:925-946

## go-04
Answer: Not since Go 1.22. Before that, "for" loop variables were created once and updated on each iteration, so closures shared them. In Go 1.22 each iteration creates new variables. This applies to files that require Go 1.22 or newer (through the go.mod file or a per-file build constraint). For such files, `vet` no longer reports loop variables captured by function literals. In older code you need a new variable per iteration, for example by passing the variable to the closure as an argument.
Sources: doc/go1.22.md:24-32; doc/go1.22.md:133-143; doc/faq.md:1481-1494

## go-05
Answer: Starting with Go 1.25, on Linux the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower value. In Kubernetes this limit generally corresponds to the "CPU limit" option. The "CPU requests" option is not considered. On all operating systems, the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes. Both behaviours are turned off if `GOMAXPROCS` is set manually (the environment variable or `runtime.GOMAXPROCS`). They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:100-121

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled on Linux, macOS and Windows for 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-383

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011` (since Go 1.13). Yes, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:32-57

## go-08
Answer: Since Go 1.24, a type alias can be parameterized like a defined type. In 1.24 the feature could still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting was to be removed in Go 1.25.
Sources: doc/go1.24.md:18-25

## go-09
Answer: Go 1.19 introduced it. The environment variable is `GOMEMLIMIT`; the equivalent function is `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages. It is respected even with `GOGC=off`. Small limits (tens of MB or less) are less likely to be respected.
Sources: doc/go1.19.md:147-170; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on toolchain switching. The form `<name>+auto` sets which toolchain to start from. The `toolchain` directive in go.mod suggests a minimum toolchain, which may be newer than the strict `go` minimum. It only has an effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:40-64; doc/go1.21.md:167-176; ref/mod.md:629-650

## go-11
Answer: Yes, since Go 1.21 the `-pgo` build flag defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory and uses it if present. `-pgo=off` turns PGO off. In Go 1.20, `auto` was opt-in and required a single main package.
Sources: doc/go1.21.md:178-189; doc/go1.21.md:258-268; doc/go1.20.md:141-169

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Placeholders depend on the database and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:5-33; doc/database/querying.md:59-62

## go-14
Answer: No. A pre-release version (for example `vx.x.x-beta.2`) is an alpha or beta milestone and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:73-79; doc/modules/version-numbers.md:146-149; doc/modules/release-workflow.md:97-101

## go-15
Answer: The lexical section of the reference lists `module`, `go`, `require`, `replace`, `exclude` and `retract` as allowed keywords. The grammar also includes `tool` and `ignore` directives, and the reference documents `toolchain` and `godebug` directives as well.
Sources: ref/mod.md:381-398; ref/mod.md:469-495; ref/mod.md:627-677

## go-16
Answer: `GOPROXY` is a list of proxy URLs. If a URL is followed by a comma, the go command tries the next one only after a 404 (Not Found) or 410 (Gone) response. With a pipe (`|`), it moves on after any error. Any other error status after a comma does not fall back. The default `https://proxy.golang.org,direct` does not fall back to `direct` on errors.
Sources: ref/mod.md:269-328; ref/mod.md:3713-3740; doc/go1.15.md:102-111; doc/modules/managing-dependencies.md:577-578

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (live heap plus GC roots). The formula is: target heap = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set (stacks and globals) counts, but only as of Go 1.18. Before that, only the live heap was counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. The `-fuzz` value is a regex that must match a single fuzz test. By default all other tests in the package run first, and fuzzing then continues indefinitely unless you set `-fuzztime`. Other useful flags are `-fuzzminimizetime` (default 60s) and `-parallel` (default `$GOMAXPROCS`). Plain `go test` runs only the seed corpus. Fuzzing should run on a platform with coverage instrumentation (AMD64 or ARM64).
Sources: doc/security/fuzz/index.md:72-93; doc/security/fuzz/index.md:179-199

## go-20
Answer: NOT DOCUMENTED. The documents don't mention Django or Ruby on Rails, and they say nothing about deploying a Go service with them.
Sources: doc/faq.md:371-395; doc/jsonv2-migration.md:248-255

## go-21
Answer: NOT DOCUMENTED. Terraform and Ansible don't appear in the documents. The FAQ only notes that Docker and Kubernetes are cloud infrastructure projects written in Go.
Sources: doc/faq.md:202-219

## go-22
Answer: NOT DOCUMENTED. The documents don't cover training machine learning models or running blockchain nodes in Go.
Sources: doc/faq.md:2046-2057; doc/index.html:extracted-lines:273-277

## go-23
Answer: NOT DOCUMENTED. The GC guide explains how GOGC works and that it is set through the `GOGC` environment variable or `SetGCPercent` (`GOGC=off` disables the GC). Its examples use a value of 100, but it never says what the default is.
Sources: doc/gc-guide.html:extracted-lines:93-119; doc/gc-guide.html:extracted-lines:129-157

## go-24
Answer: NOT DOCUMENTED. The documents say `https://proxy.golang.org` is part of the default `GOPROXY` value, but they don't say how many modules it serves.
Sources: doc/go1.15.md:102-111; ref/mod.md:3713-3740