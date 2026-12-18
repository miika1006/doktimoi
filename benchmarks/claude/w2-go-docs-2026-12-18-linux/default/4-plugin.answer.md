The documents answer 19 of the 24 questions. Five are not documented: go-20 to go-24. For go-23, the GC guide uses GOGC 100 in examples but never says it is the default.

## go-01
Answer: No. Go has no ternary operator (`?:`). Use an if-else statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because it was often used to write hard-to-read expressions, and the if-else form is clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." Use goroutines and channels so that only one goroutine at a time is responsible for a given piece of data. The `sync` and `sync/atomic` packages are still fine for simple tasks such as reference counts or small-scale mutual exclusion. Large programs often use both approaches.
Sources: doc/faq.md:1287-1312; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map. On a slice it does not delete anything; it sets all elements to zero. The matching `reflect` method is `Value.Clear`.
Sources: doc/go1.21.md:38, 46-50, 925-938

## go-04
Answer: Not since Go 1.22. Before 1.22, a "for" loop created its variables once and updated them each iteration, so closures shared them. In Go 1.22 each iteration creates new variables. This applies to files that require Go 1.22 or newer, through go.mod or a per-file build constraint. For older semantics, the workaround is to pass the variable into the closure as an argument.
Sources: doc/go1.22.md:26-32, 133-143; doc/faq.md:1481-1494

## go-05
Answer: Starting with Go 1.25, on Linux the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the limit. The runtime also updates GOMAXPROCS periodically when the CPU count or the limit changes. In Kubernetes this limit usually corresponds to the "CPU limit" option. The "CPU requests" option is ignored. Both behaviours are turned off if GOMAXPROCS is set by environment variable or by `runtime.GOMAXPROCS`. They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:100-121

## go-06
Answer: In Go 1.17, benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled on Linux, macOS and Windows for 64-bit x86 only: linux/amd64, darwin/amd64 and windows/amd64.
Sources: doc/go1.17.md:373-381

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011` (Go 1.13 and later). Yes, digits can be grouped with underscores, as in `0b_1010_0110`. An underscore may go between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. A type alias can now take type parameters like a defined type. In 1.24 it could be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting was due to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 added the soft memory limit. It is set with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`. Small limits of tens of MB or less are less likely to be respected.
Sources: doc/go1.19.md:149-170

## go-10
Answer: The default `GOTOOLCHAIN` setting is `auto`, which turns on automatic toolchain switching. The `<name>+auto` form, for example `go1.21.3+auto`, sets the starting default. The `toolchain` line in go.mod suggests a toolchain, and the `go` line states the minimum required version.
Sources: doc/toolchain.md:40-64

## go-11
Answer: Yes, starting with Go 1.21. The `-pgo` flag defaults to `-pgo=auto`. The go command then looks for a file named `default.pgo` in the main package's directory and uses it if it is there. `-pgo=off` turns PGO off.
Sources: doc/go1.21.md:180-189, 260-268; doc/go1.20.md:153-162

## go-12
Answer: Two idle connections by default. You can change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/sql-injection.md:23-25

## go-14
Answer: No. Pre-release versions such as `v1.5.0-beta` or `vx.x.x-beta.2` are unstable. They are not subject to compatibility requirements and are not assumed to be compatible with other versions. A pre-release sorts before its release version.
Sources: ref/mod.md:130-133, 4772-4778; doc/modules/version-numbers.md:73-76

## go-15
Answer: The allowed keywords are `module`, `go`, `require`, `replace`, `exclude` and `retract`.
Sources: ref/mod.md:397-401

## go-16
Answer: If no module is found at that proxy, the go command tries the next entry in the `GOPROXY` list, and reports an error when no entries are left. With a comma separator it moves on only after a 404 or 410 response. With a pipe it moves on after any error. Any other error status stops the fallback. If a module is found but does not contain the package, an error is reported.
Sources: ref/mod.md:303-312, 3713-3740; doc/go1.15.md:102-111

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 MiB live heap plus 2 MiB of roots). The formula is: Target heap = Live heap + (Live heap + GC roots) × GOGC/100. Yes, the root set counts, but only as of Go 1.18. Before that, only the live heap was counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init`, for example `go mod init example.com/greetings`, which prints "go: creating new go.mod: module example.com/greetings".
Sources: doc/tutorial/create-module.html:extracted-lines:24-65; doc/tutorial/call-module-code.html:extracted-lines:1-32

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`; the tutorial uses `go test -fuzz=Fuzz`. Useful options:
- `-fuzztime` sets how long to run; by default it runs indefinitely.
- `-fuzzminimizetime` defaults to 60 seconds; `0` turns minimization off.
- `-parallel` defaults to `$GOMAXPROCS`.

Fuzzing runs until an input fails or you stop it. A failing input is saved in testdata/fuzz and runs on later `go test` runs, even without `-fuzz`.
Sources: doc/security/fuzz/index.md:97-100, 181-199; doc/tutorial/fuzz.md:304-348

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django or Ruby on Rails.
Sources: none

## go-21
Answer: NOT DOCUMENTED. The documents do not mention Terraform, Ansible or infrastructure provisioning.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents do not cover machine-learning training or blockchain nodes; searches only matched general "learning resources" text.
Sources: doc/index.html:extracted-lines:273-277

## go-23
Answer: NOT DOCUMENTED. The GC guide explains that GOGC is set with the `GOGC` environment variable or `SetGCPercent`, that `GOGC=off` turns the GC off, and it uses GOGC=100 in examples. It never says 100 is the default.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents say proxy.golang.org is the default, Google-run public module mirror, but give no count of modules it serves.
Sources: doc/modules/managing-dependencies.md:550-553; ref/mod.md:3507-3516