All 24 questions are answered below from the supplied docs. Five are not documented: go-20 to go-24. Two answers needed judgement:
- **go-15:** the docs disagree with themselves.
- **go-23:** the GC guide only uses GOGC=100 in examples and never says it is the default, so I marked it not documented.

## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because it was often used to write hard-to-read expressions. The `if-else` form is longer but clearer, and a language only needs one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." For higher-level coordination, use goroutines and channels, and structure the program so only one goroutine at a time is responsible for a given piece of data. For simple tasks, such as reference counts or small-scale mutual exclusion, the low-level `sync` and `sync/atomic` packages are appropriate. Large programs are likely to use both.
Sources: doc/faq.md:1287-1312; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. The matching reflection method is `reflect.Value.Clear`.
Sources: doc/go1.21.md:38, 46-50, 925-938

## go-04
Answer: Not since Go 1.22. Each iteration of a `for` loop now creates new variables, which avoids accidental sharing. Before 1.22 the variables were created once and updated each iteration, so closures shared them. The fix then was to pass the value as an argument to the closure. When a file requires Go 1.22 or newer (through go.mod or a build constraint), `vet` no longer reports these captures.
Sources: doc/go1.22.md:26-32, 133-143; doc/faq.md:1446-1494, 1515-1518

## go-05
Answer: From Go 1.25, on Linux, the runtime considers the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower value. The runtime also updates it periodically if the CPU count or cgroup limit changes. In Kubernetes the cgroup limit generally corresponds to the "CPU limit" option. The "CPU requests" option is ignored. Both behaviours are turned off if `GOMAXPROCS` is set manually (environment variable or `runtime.GOMAXPROCS`). They can also be turned off with `GODEBUG` `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:100-121

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed about 5% better performance and about 2% smaller binaries. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:373-382

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011` (Go 1.13). Yes, digits can be grouped with underscores, such as `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24: a type alias can be parameterized like a defined type. In 1.24 the feature can be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting will be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 added the soft memory limit. It is set with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and other runtime-managed memory, and it is respected even with `GOGC=off`. Small limits (tens of MB or less) are less likely to be respected.
Sources: doc/go1.19.md:149-170; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. The form `<name>+auto` sets a starting default. The `toolchain` directive in go.mod declares a suggested minimum toolchain, which may be newer than the `go` line. It cannot be lower than the `go` version. It only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:40-64; ref/mod.md:629-650; doc/go1.21.md:167-176

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`, and the go command uses a file named `default.pgo` in the main package's directory if one exists. `-pgo=off` turns PGO off, and you can pass a specific profile path instead. Before Go 1.21 the default was `-pgo=off`.
Sources: doc/go1.21.md:180-189, 260-268; doc/pgo.md:55-71

## go-12
Answer: Two idle connections by default. Change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:9-12; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version (for example `vx.x.x-beta.2`) is an alpha or beta milestone and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:73-79, 146-149; doc/modules/release-workflow.md:99-104

## go-15
Answer: The lexical section lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference is inconsistent, though: its grammar also lists `tool` and `ignore` directives, and it documents a separate `toolchain` directive.
Sources: ref/mod.md:397-398, 471-485, 629-650

## go-16
Answer: The go command tries each proxy in `GOPROXY` in order until it gets a successful response or a terminal error. A 404 (Not Found) or 410 (Gone) means the module isn't on that server. What happens next depends on the separator after that URL:
- **Comma:** it moves to the next URL after a 404 or 410, and treats any other error as terminal.
- **Pipe:** it moves to the next source after any error, including timeouts.
Sources: ref/mod.md:4466-4482

## go-17
Answer: 5 MiB. The formula is (8 + 1 + 1 MiB) × 50/100. Yes, the root set (stacks and globals) counts, but only as of Go 1.18. Before that, only the live heap counted. The formula is target heap = live heap + (live heap + GC roots) × GOGC/100.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init` with the module path, which in the tutorial is `go mod init example.com/greetings`. It prints "go: creating new go.mod: module example.com/greetings". The later caller step uses `go mod init example.com/hello`.
Sources: doc/tutorial/create-module.html:extracted-lines:24-65; doc/tutorial/call-module-code.html:extracted-lines:1-32

## go-19
Answer: Run `go test -fuzz=FuzzTestName`, where the `-fuzz` value is a regex matching a single fuzz test. By default the package's other tests run before fuzzing starts. Without `-fuzz`, `go test` runs the fuzz test only against its seed corpus, like a unit test. `go test -run=FuzzReverse` runs just that test without fuzzing. Fuzzing runs until it finds a failure or you stop it. It should run on a platform with coverage instrumentation (AMD64 or ARM64).
Sources: doc/security/fuzz/index.md:72-93, 184-189; doc/tutorial/fuzz.md:293-302

## go-20
Answer: NOT DOCUMENTED. The documents don't mention Django or Ruby on Rails, and the deployment-related search found nothing relevant.
Sources: none

## go-21
Answer: NOT DOCUMENTED. The documents don't mention Terraform, Ansible or infrastructure provisioning.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents don't mention blockchain nodes or training machine-learning models.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC, uses GOGC=100 in its examples, and says it can be set with the `GOGC` variable or `SetGCPercent`, or turned off with `GOGC=off`. It never states a default value.
Sources: doc/gc-guide.html:extracted-lines:93-107, 109-119

## go-24
Answer: NOT DOCUMENTED. The documents say the go command downloads public modules from the Go module mirror (proxy.golang.org) by default, but they give no number of modules served.
Sources: ref/mod.md:3510-3515; doc/modules/managing-dependencies.md:550-553; doc/go1.13.md:23-30