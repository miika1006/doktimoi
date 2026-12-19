I answered 21 of the 24 questions from the docs. Questions go-20, go-22 and go-23 are marked NOT DOCUMENTED. For go-21 the docs never mention Terraform or Ansible, but they do say Kubernetes is written in Go, so I gave a partial answer.

## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if expr { n = trueVal } else { n = falseVal }` statement instead. The designers left `?:` out because it was used too often to build impenetrably complex expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." In other words, pass data between goroutines (for example over channels) rather than having them share memory directly.
Sources: doc/faq.md:1306; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in. It clears the contents of a map, and on a slice it zeros the contents rather than removing elements. `reflect.Value.Clear` does the same thing.
Sources: doc/go1.21.md:932-946

## go-04
Answer: Not since Go 1.22. Before 1.22, a "for" loop's variables were created once and updated on each iteration, so closures shared them. The fix then was to pass the variable as an argument to the closure. From Go 1.22, each iteration creates new variables, to avoid accidental sharing. This applies to code that requires Go 1.22 or newer through go.mod or a per-file build constraint. `vet` no longer reports such loop-variable captures in that code.
Sources: doc/go1.22.md:24-33, 129-143; doc/faq.md:1481-1494

## go-05
Answer: From Go 1.25 on Linux, the runtime takes into account the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the limit. Before 1.25 the default was `runtime.NumCPU`. In Kubernetes the cgroup limit generally corresponds to the "CPU limit" option. The "CPU requests" option is ignored. On all operating systems, the runtime also updates `GOMAXPROCS` periodically when the CPU count or cgroup limit changes.
Sources: doc/go1.25.md:100-112

## go-06
Answer: It made programs about 5% faster and binaries about 2% smaller, measured on a representative set of Go packages and programs. It shipped in Go 1.17 and was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-383

## go-07
Answer: The prefix is `0b` or `0B`, for example `0b1011` (since Go 1.13). Yes, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:37-44, 51-57

## go-08
Answer: Since Go 1.24. In that release the feature could still be turned off with `GOEXPERIMENT=noaliastypeparams`, but the release notes say that setting will be removed for Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. It is set with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit works together with GOGC and still applies when `GOGC=off`.
Sources: doc/go1.19.md:150-163

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. The form `<name>+auto` sets a starting toolchain that can still switch to a newer one. In go.mod (or go.work), the `toolchain` line sets the preferred toolchain and takes precedence over the `go` line. The `go` line sets the minimum required Go version.
Sources: doc/toolchain.md:20-60

## go-11
Answer: Yes, from Go 1.21 (it was a preview in 1.20). The `-pgo` flag defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it to build that program with profile-guided optimization. The release notes report typical gains of 2–7%.
Sources: doc/go1.21.md:180-186, 260-268

## go-12
Answer: Two idle connections by default. You can change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Parameter placeholders depend on the database system and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:9-12; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` carries no stability guarantees. Versions with a pre-release suffix (or major version 0) are unstable and not bound by compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:73-78; ref/mod.md:130-133

## go-15
Answer: The reference lists `module`, `go`, `require`, `replace`, `exclude` and `retract`.
Sources: ref/mod.md:397-401

## go-16
Answer: The go command tries each proxy in `GOPROXY` in order until it gets a success or a terminal error. A proxy signals that it doesn't have the module with a 404 or 410 status. What happens next depends on the separator after that URL:
- **Comma:** the go command moves to the next URL only after a 404 or 410. Any other error is terminal.
- **Pipe (`|`):** the go command moves to the next source after any error, including timeouts.
Sources: ref/mod.md:4464-4482

## go-17
Answer: 5 MiB. That is 50% of the 10 MiB of work (8 MiB live heap plus 1 MiB stacks plus 1 MiB globals). The formula is: target heap = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set counts, but only since Go 1.18. Before that only the live heap was counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example/hello`, which prints `go: creating new go.mod: module example/hello`.
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz=FuzzTestName`, where the `-fuzz` value is a regex that matches a single fuzz test. A plain `go test` (or `go test -run=FuzzName`) only runs the seed corpus as a unit test. By default all other tests in the package run before fuzzing starts, and fuzzing can run indefinitely if it finds no errors. Fuzzing should run on a platform with coverage instrumentation, currently AMD64 or ARM64.
Sources: doc/security/fuzz/index.md:74-93, 184-189; doc/tutorial/fuzz.md:293-302

## go-20
Answer: NOT DOCUMENTED. The docs don't mention Django or Ruby on Rails. The closest material is a tutorial on building a RESTful web service in Go with the Gin framework.
Sources: doc/tutorial/web-service-gin.md:6-35

## go-21
Answer: NOT DOCUMENTED. The docs don't mention Terraform or Ansible. The FAQ only says Go is widely used in cloud computing and that Docker and Kubernetes are written in Go.
Sources: doc/faq.md:202-219

## go-22
Answer: NOT DOCUMENTED. The docs say nothing about machine learning or blockchain nodes.
Sources: doc/faq.md:189-219; doc/index.html:extracted-lines:273-277

## go-23
Answer: NOT DOCUMENTED. The GC guide uses GOGC=100 in its examples and explains that GOGC is set through the `GOGC` environment variable or `SetGCPercent`, and can be turned off with `GOGC=off`. It never states a default value.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The docs say the go command uses the Go module mirror (proxy.golang.org) by default for public modules, but give no count of the modules it serves.
Sources: ref/mod.md:3491-3522; doc/modules/managing-dependencies.md:550-553