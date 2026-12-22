## go-01
Answer: No. Go has no ternary `?:` operator. Write an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The `if-else` form is longer but clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating."
Sources: doc/faq.md:1306-1310; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the built-in function `clear`. On a map it deletes all elements; on a slice it zeroes all elements. The matching new `reflect.Value.Clear` method does the same.
Sources: doc/go1.21.md:46-50; doc/go1.21.md:932-937

## go-04
Answer: No, not since Go 1.22. Before that, the variables declared by a `for` loop were created once and updated on each iteration, so closures shared them. In Go 1.22 each iteration creates new variables, which avoids accidental sharing bugs. With the old behaviour, the workaround was to pass the variable to the closure as an argument.
Sources: doc/go1.22.md:30-32; doc/faq.md:1481-1494

## go-05
Answer: This applies from Go 1.25. On Linux, the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this limit generally corresponds to the "CPU limit" option; the "CPU requests" option is ignored. On all operating systems the runtime also periodically updates `GOMAXPROCS` when the CPU count or cgroup limit changes. Both behaviours are disabled if `GOMAXPROCS` is set manually (environment variable or `runtime.GOMAXPROCS`). They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`. Before 1.25, the default was the number of logical CPUs at startup.
Sources: doc/go1.25.md:94-121

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`). Later, Go 1.19 added register-based argument passing on `riscv64`, with typical gains of 10% or more.
Sources: doc/go1.17.md:371-383; doc/go1.19.md:64-67

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011`; this arrived in Go 1.13. Yes, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24, which lets a type alias be parameterized like a defined type. In 1.24 the feature can still be disabled with `GOEXPERIMENT=noaliastypeparams`, but that setting is due to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. Set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`.
Sources: doc/go1.19.md:150-166; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on toolchain switching. The `<name>+auto` form, such as `go1.21.3+auto`, sets the starting default toolchain instead. The `toolchain` directive in `go.mod` sets a suggested minimum toolchain, which may be newer than the strict `go` minimum. If a `go.mod` has no `toolchain` line, it is treated as if the line matched the `go` version.
Sources: doc/toolchain.md:47-60; doc/go1.21.md:167-176; doc/toolchain.md:145-146

## go-11
Answer: Yes, since Go 1.21, where `-pgo` defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory. If it finds one, it uses it to build that program with PGO.
Sources: doc/go1.21.md:180-187; doc/go1.21.md:260-268; doc/pgo.md:55-56

## go-12
Answer: Two idle connections at any given moment by default. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the DBMS and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:10-26; doc/database/prepared-statements.md:9-12

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` carries no stability guarantees.
Sources: doc/modules/version-numbers.md:73-75, 146-149; doc/modules/release-workflow.md:99-104

## go-15
Answer: The allowed keywords are `module`, `go`, `require`, `replace`, `exclude` and `retract`. Separately, Go 1.21 notes describe a `toolchain` directive, although the keyword list in the lexical elements section does not include it.
Sources: ref/mod.md:383-400; doc/go1.21.md:174-176

## go-16
Answer: It depends on the separator after the proxy URL in `GOPROXY`:
- **Comma:** the go command tries the next source only after a 404 (Not Found) or 410 (Gone) response.
- **Pipe (`|`):** it tries the next source after any error, including timeouts.

The default `GOPROXY` is `https://proxy.golang.org,direct`. So when the proxy returns 404 or 410, the go command falls back to downloading directly from the repository, but it does not fall back for other errors.
Sources: ref/mod.md:2895-2906; doc/go1.15.md:102-111; doc/modules/managing-dependencies.md:560-582

## go-17
Answer: 5 MiB. That is 50% of the 10 MiB of work: 8 MiB live heap plus 1 MiB stacks plus 1 MiB globals. Yes, the root set counts, but only as of Go 1.18; before that GOGC counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. The default settings work for most cases. Other options are `-fuzztime` and `-fuzzminimizetime`, and `go clean -fuzzcache` clears the fuzz cache.
Sources: doc/security/fuzz/index.md:181-186; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. The documents never mention Django, Ruby or Rails; nothing found covers deploying a Go service with them.
Sources: doc/faq.md:1370-1404 (checked); doc/gc-guide.html:extracted-lines:203-209 (checked)

## go-21
Answer: NOT DOCUMENTED. Neither Terraform nor Ansible appears anywhere in the documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. No document mentions blockchain, and no machine learning content was found. The docs only point to the Go Wiki and its Learn page for other resources.
Sources: doc/index.html:extracted-lines:273-277; doc/faq.md:2048-2057

## go-23
Answer: NOT DOCUMENTED. The GC guide explains that GOGC is set with the `GOGC` environment variable or `SetGCPercent`, and that `GOGC=off` disables the GC. Its examples use GOGC 100, 50 and 200, but it never says which value is the default.
Sources: doc/gc-guide.html:extracted-lines:93-127

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as the default public, Google-run module mirror, but give no count of the modules it serves.
Sources: doc/modules/managing-dependencies.md:550-568; ref/mod.md:3507-3516