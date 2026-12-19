I searched the docs with the indexed search tool. 19 questions have documented answers. Five (go-20, go-21, go-22, go-23, go-24) are not documented.

## go-01
Answer: No. Go has no ternary operator (`?:`). Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/faq.md:1306; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map and zeroes all elements of a slice. In the same release, `reflect.Value.Clear` does the same thing.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-938

## go-04
Answer: Not since Go 1.22. Before that, the variables declared by a `for` loop were created once and updated on each iteration, so closures shared them. The usual fix was to pass the value to the closure as an argument. In Go 1.22 each iteration creates new variables. Because of this, `vet` no longer reports references to loop variables from function literals in files that require Go 1.22 or newer (set by go.mod or a per-file build constraint).
Sources: doc/go1.22.md:26-32; doc/go1.22.md:133-143; doc/faq.md:1481-1494; doc/faq.md:1515-1518

## go-05
Answer: Since Go 1.25, on Linux the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower value. On all OSes, the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes. In Kubernetes, the cgroup limit usually corresponds to the "CPU limit" option. The "CPU requests" option is ignored. Before 1.25, the default was the number of logical CPUs at startup.
Sources: doc/go1.25.md:100-112

## go-06
Answer: Go 1.17's register-based calling convention gave about 5% better performance on benchmarks, and binaries were typically about 2% smaller. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011` (added in Go 1.13). Yes, digits can be grouped with underscores, for example `1_000_000` or `0b_1010_0110`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:37-44; doc/go1.13.md:51-57

## go-08
Answer: Since Go 1.24, which lets a type alias take type parameters like a defined type. In 1.24 the feature can be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting was planned for removal in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable or `runtime/debug.SetMemoryLimit`.
- **What it covers:** the Go heap and all other memory the runtime manages. It excludes external memory such as the binary's mappings and memory managed in other languages.
- **With GOGC:** it works together with `GOGC` and is respected even when `GOGC=off`.
- **Reliability:** small limits (tens of MB or less) are less likely to be respected.
Sources: doc/go1.19.md:147-172

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which turns on automatic toolchain switching. The `toolchain` directive in go.mod suggests a toolchain. Its version cannot be lower than the `go` directive's version. It only has an effect when the module is the main module and the default toolchain is older than the suggested one. The `go` line sets the minimum required Go version.
Sources: doc/toolchain.md:20-46; doc/toolchain.md:47-60; ref/mod.md:629-634

## go-11
Answer: Yes, from Go 1.21. The `-pgo` flag defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it to build that program with PGO. PGO was a preview in Go 1.20.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`. Pairing it with `DB.SetConnMaxIdleTime` releases the extra connections later when the system is quiet.
Sources: doc/database/manage-connections.md:45-54; doc/database/manage-connections.md:63-67

## go-13
Answer: No. Placeholders depend on the database and driver. For example, the pq driver for Postgres needs `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:5-12

## go-14
Answer: No. A version with a pre-release suffix (or a major version of 0) is unstable and has no compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: ref/mod.md:130-133; doc/modules/version-numbers.md:62-65

## go-15
Answer: The "Lexical elements" section lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference also documents `toolchain`, `godebug` and `ignore` directives in go.mod. A keyword can be factored out of adjacent lines to form a block.
Sources: ref/mod.md:343-356; ref/mod.md:397-398; ref/mod.md:629-634; ref/mod.md:654-677; ref/mod.md:756-782

## go-16
Answer: It tries each proxy in `GOPROXY` in order. If a proxy returns 404 (Not Found) or 410 (Gone) and its URL is followed by a comma, the go command moves on to the next entry. Other errors are terminal. If the URL is followed by a pipe (`|`), it moves on after any error, including timeouts. The default `https://proxy.golang.org,direct` does not fall back to `direct` on other errors.
Sources: ref/mod.md:4469-4481; ref/mod.md:3713-3740; doc/go1.15.md:102-111

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 + 1 + 1). The formula is: target heap = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set counts, but only since Go 1.18. Before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example/hello`, which prints `go: creating new go.mod: module example/hello`. This turns on dependency tracking for your code.
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. Related flags are `-fuzztime` and `-fuzzminimizetime`, and `go clean -fuzzcache` clears the fuzz cache. These were added in Go 1.18. Other settings are in the `cmd/go` docs and `go help testflag`.
Sources: doc/security/fuzz/index.md:184-189; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. The docs do not mention Django or Ruby on Rails, or deploying with them.
Sources: doc/faq.md:371-395 (checked; not relevant), search over all docs

## go-21
Answer: NOT DOCUMENTED. Nothing in the docs mentions Terraform, Ansible or infrastructure provisioning.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The docs say nothing about training machine learning models or running blockchain nodes.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide never says what the default is. It explains GOGC with example values (50, 100, 200), and says it is set with the `GOGC` environment variable or `runtime/debug.SetGCPercent`, and that `GOGC=off` turns the GC off.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The docs only say that the default `GOPROXY` is `https://proxy.golang.org,direct`, a public proxy run by Google. They give no count of modules served.
Sources: ref/mod.md:3868-3877; doc/modules/managing-dependencies.md:560-568