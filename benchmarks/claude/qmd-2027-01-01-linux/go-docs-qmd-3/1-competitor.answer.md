## go-01
Answer: No. Go has no `?:` (ternary) operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left it out because they had seen it used too often to build hard-to-read expressions, and they consider the longer `if-else` form clearer.
Sources: doc/faq.md:1520-1539

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." Use goroutines and channels, and structure the program so that only one goroutine at a time is responsible for a given piece of data.
Sources: doc/faq.md:1298-1310; doc/effective_go.html:2726-2727

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map, and on a slice it zeroes all the elements.
Sources: doc/go1.21.md:46-50

## go-04
Answer: No, not since Go 1.22. Before 1.22, the variables declared by a "for" loop were created once and updated on each iteration. In Go 1.22 each iteration creates new variables, to avoid accidental sharing bugs.
Sources: doc/go1.22.md:24-32

## go-05
Answer: Since Go 1.25, on Linux the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the lower limit. On all OSes the runtime also updates GOMAXPROCS periodically if the CPU count or the cgroup limit changes. In Kubernetes the cgroup limit usually matches the "CPU limit" option, and the runtime ignores the "CPU requests" option. Both behaviours turn off if GOMAXPROCS is set manually (environment variable or `runtime.GOMAXPROCS`). They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:96-121

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed about 5% better performance and about 2% smaller binaries. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: The prefix is `0b` or `0B` (e.g. `0b1011`), added in Go 1.13. Yes, digits can be grouped with underscores (e.g. `0b_1010_0110`, `1_000_000`). An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:32-57

## go-08
Answer: Since Go 1.24, when a type alias became able to take type parameters like a defined type. Go 1.23 only had preview support behind `GOEXPERIMENT=aliastypeparams`. The Go 1.28 draft notes say that by mistake the compiler checked for language version 1.23 instead of 1.24. From Go 1.28, declaring a generic alias requires `go 1.24` or later.
Sources: doc/go1.24.md:21-24; doc/go1.23.md:39-42; doc/go1.28.md:110-119

## go-09
Answer: Go 1.19 introduced it. It is set with the `GOMEMLIMIT` environment variable or `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages. It is respected even when `GOGC=off`.
Sources: doc/go1.19.md:149-164; doc/gc-guide.html:643-645

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. A form like `go1.21.3+auto` sets the starting toolchain but still allows switching to a newer one. The `toolchain` directive declares a suggested toolchain; its version cannot be lower than the `go` directive's version. The `go` line itself sets the minimum required Go version.
Sources: doc/toolchain.md:32-56, 134-136; ref/mod.md:629-631

## go-11
Answer: Yes. Since Go 1.21 the `-pgo` flag defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it to enable PGO. `go build` finds `default.pgo` automatically. PGO expects a CPU pprof profile.
Sources: doc/go1.21.md:180-186; doc/pgo.md:6, 53-56

## go-12
Answer: Two idle connections by default. Raising the limit can avoid frequent reconnects in programs with a lot of parallelism.
Sources: doc/database/manage-connections.md:51-54

## go-13
Answer: No. Parameter placeholders depend on the DBMS and driver. For example, the pq driver for Postgres needs `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:9-12

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks a milestone like an alpha or beta and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:74-78

## go-15
Answer: The lexical section of the go.mod reference lists `module`, `go`, `require`, `replace`, `exclude` and `retract` as the allowed keywords. However, its grammar also includes `tool` and `ignore` directives, and it documents a separate `toolchain` directive as well.
Sources: ref/mod.md:397-398, 475-485, 629-644

## go-16
Answer: With a comma-separated `GOPROXY` list, the go command moves to the next proxy (and finally `direct`) only if the current one answers 404 (Not Found) or 410 (Gone). Any other error status stops it from falling back. With a pipe (`|`) separator, it tries the next entry after any error (Go 1.15 and later). The default `https://proxy.golang.org,direct` does not fall back to `direct` on errors.
Sources: ref/mod.md:3726-3740; doc/go1.15.md:102-111

## go-17
Answer: 5 MiB. The GC work here is 8 + 1 + 1 = 10 MiB, and GOGC 50 allows 50% of that. The formula is target heap = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set counts, but only as of Go 1.18; before that GOGC counted only the live heap.
Sources: doc/gc-guide.html:433-455

## go-18
Answer: `go mod init example/hello`, which prints `go: creating new go.mod: module example/hello`.
Sources: doc/tutorial/getting-started.html:103-126

## go-19
Answer: Run `go test -fuzz=FuzzTestName`, where the `-fuzz` value is a regex that matches a single fuzz test. Without `-fuzz`, `go test` runs fuzz tests like unit tests using only the seed corpus. By default all other tests in the package run before fuzzing starts. Fuzzing keeps going until it finds a failing input or you cancel it (e.g. Ctrl^C). It should run on a platform with coverage instrumentation (currently AMD64 and ARM64). The tutorial uses `go test -fuzz=Fuzz`.
Sources: doc/security/fuzz/index.md:72-100; doc/tutorial/fuzz.md:309

## go-20
Answer: NOT DOCUMENTED. Searches for Django, Rails and deployment found nothing in the corpus.
Sources: none

## go-21
Answer: NOT DOCUMENTED. Searches for Terraform, Ansible and provisioning found nothing in the corpus.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents don't cover machine learning or blockchain; hits for "machine" were only about machine code.
Sources: doc/index.html:14; doc/faq.md:290

## go-23
Answer: NOT DOCUMENTED. The GC guide says GOGC can be set with the `GOGC` environment variable or `SetGCPercent`, or turned off with `GOGC=off`, and its examples use GOGC=100, but it never states the default.
Sources: doc/gc-guide.html:440-446, 481-492

## go-24
Answer: NOT DOCUMENTED. The documents say the go command uses the Go module mirror proxy.golang.org for public modules by default, but they don't give the number of modules it serves.
Sources: ref/mod.md:3510-3512; doc/modules/managing-dependencies.md:551-554