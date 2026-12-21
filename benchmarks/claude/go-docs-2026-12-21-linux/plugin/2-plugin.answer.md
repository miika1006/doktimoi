I found answers for 19 of the 24 questions. Five are not in the documents: go-20, go-21, go-22, go-23 and go-24.

## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1520-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/faq.md:1283-1312 (line 1306); doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the built-in `clear` (one of three new built-ins in that release). On a map it deletes all elements; on a slice it sets every element to its zero value.
Sources: doc/go1.21.md:36-50

## go-04
Answer: No, not since Go 1.22. Before 1.22, a "for" loop's variables were created once and updated on each iteration, so closures (for example, ones run as goroutines) could share them. You had to pass the variable as an argument or write `v := v`. Since Go 1.22, each iteration creates new variables, which removes this accidental sharing.
Sources: doc/go1.22.md:26-33; doc/faq.md:1444-1518

## go-05
Answer: From Go 1.25, on Linux the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the lower value. In Kubernetes this limit usually matches the "CPU limit" setting. The "CPU requests" setting is ignored. On all operating systems, the runtime also updates GOMAXPROCS periodically if the CPU count or the cgroup limit changes. Before 1.25, the default was the number of logical CPUs at startup (`runtime.NumCPU`).
Sources: doc/go1.25.md:94-121

## go-06
Answer: The register-based convention arrived in Go 1.17. Benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011` (Go 1.13). Yes, digits can be grouped with underscores, as in `1_000_000` or `0b_1010_0110`. An underscore may appear between any two digits, or between the literal prefix and the first digit.
Sources: doc/go1.13.md:32-57

## go-08
Answer: Since Go 1.24, which lets a type alias take type parameters like a defined type. In 1.24 you can still turn it off with `GOEXPERIMENT=noaliastypeparams`, but that setting is due to be removed in Go 1.25.
Sources: doc/go1.24.md:18-25

## go-09
Answer: Go 1.19 introduced it. Set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages. It does not cover external memory, such as the binary's mappings, memory managed by other languages, or memory the OS holds for the program.
Sources: doc/go1.19.md:147-160; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. The `toolchain` line in `go.mod` (or `go.work`) sets a preferred toolchain, and it takes precedence over the `go` line when choosing which toolchain to use. The `go` line sets the minimum required Go version. If there is no `toolchain` line, `go 1.21.0` is treated as `toolchain go1.21.0`.
Sources: doc/toolchain.md:6-60; doc/toolchain.md:145-149; ref/mod.md:627-639

## go-11
Answer: Yes. Since Go 1.21 the `-pgo` build flag defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it for profile-guided optimization. In Go 1.20, PGO was only a preview.
Sources: doc/go1.21.md:178-186; doc/go1.21.md:258-268

## go-12
Answer: Two. You can change the limit with `DB.SetMaxIdleConns`. Raising it can avoid frequent reconnects in highly parallel programs, and `DB.SetConnMaxIdleTime` can then release the extra connections later. By default, an idle connection stays in the pool until it is needed again.
Sources: doc/database/manage-connections.md:43-67

## go-13
Answer: No. Placeholders depend on the database system and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:1-25; doc/database/prepared-statements.md:5-12

## go-14
Answer: No. A pre-release version (such as `v1.5.0-beta` or `vx.x.x-beta.2`) counts as unstable and has no compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`. The same applies to versions with major version 0.
Sources: ref/mod.md:86-133; doc/modules/version-numbers.md:28-75

## go-15
Answer: `module`, `go`, `require`, `replace`, `exclude` and `retract`. That is the complete list of keywords given in the `go.mod` lexical-elements section. The same file also documents a `toolchain` directive (see go-10).
Sources: ref/mod.md:381-401; ref/mod.md:627-639

## go-16
Answer: It depends on the separator after that proxy in `GOPROXY`. The go command tries each proxy in order until it gets a successful response or a terminal error. A proxy signals that it doesn't have the module with a 404 (Not Found) or 410 (Gone) response. After a comma, the go command moves on to the next URL only after a 404 or 410; any other error is terminal. After a pipe (`|`), it moves on after any error, including timeouts. The keyword `direct` downloads straight from version control, and `off` blocks all downloads.
Sources: ref/mod.md:4463-4500

## go-17
Answer: 5 MiB. The amount of work counted is 8 + 1 + 1 = 10 MiB, and 50% of that is 5 MiB. Yes, the root set (stacks and globals) counts: target heap = live heap + (live heap + GC roots) × GOGC/100. GOGC has included the root set only since Go 1.18; before that it counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init`, given the module path. The tutorial runs `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test` with the `-fuzz` flag and a regular expression that matches a single fuzz test, for example `go test -fuzz=Fuzz`. By default, the package's other tests run before fuzzing starts. Fuzzing can run indefinitely if it finds no errors, so you decide how long to let it run. A failing input is saved to `testdata/fuzz/<FuzzTestName>` and runs on the next plain `go test`. To run one specific corpus entry, use `-run={FuzzTestName}/{filename}`.
Sources: doc/security/fuzz/index.md:72-89; doc/tutorial/fuzz.md:304-343; doc/tutorial/fuzz.md:551-560

## go-20
Answer: NOT DOCUMENTED. The documents never mention Django or Ruby on Rails. They only note that server projects vary in deployment and containerization, and they keep their layout guidance to the Go code.
Sources: doc/modules/layout.md:253-259

## go-21
Answer: NOT DOCUMENTED. The documents never mention Terraform or Ansible.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents cover neither machine-learning model training nor blockchain nodes.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC with examples at 100, 50 and 200, says it can be set with the `GOGC` variable or `SetGCPercent`, and says `GOGC=off` turns the GC off. It never states the default value.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents say the go command downloads public modules from proxy.golang.org by default, but give no count of the modules it serves.
Sources: doc/modules/managing-dependencies.md:548-575; ref/mod.md:3507-3516