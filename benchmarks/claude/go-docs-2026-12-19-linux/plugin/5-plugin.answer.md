I found answers to 19 of the 24 questions; 5 aren't covered in the docs. On go-15, the docs disagree with themselves; the details are under that question.

## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if expr { n = trueVal } else { n = falseVal }` statement instead. The designers left `?:` out because they had seen it used too often to build impenetrably complex expressions. The if-else form is longer but clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/effective_go.html:extracted-lines:1549-1561; doc/faq.md:1306

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. The same release added `reflect.Value.Clear`, which matches it.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-938

## go-04
Answer: Not since Go 1.22. Before that, the variables declared by a `for` loop were created once and updated on each iteration, so closures shared them. From Go 1.22, each iteration creates new variables. In Go 1.22, `vet` no longer reports these references for files that require Go 1.22 or newer (set by go.mod or a build constraint). With older semantics, you pass the variable to the closure as an argument.
Sources: doc/go1.22.md:30-32; doc/go1.22.md:129-143; doc/faq.md:1481-1494; doc/faq.md:1515-1518

## go-05
Answer: As of Go 1.25, on Linux the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this usually corresponds to the "CPU limit" option. The "CPU requests" option is ignored. On all OSes, the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes. Both behaviours turn off if you set `GOMAXPROCS` manually (environment variable or `runtime.GOMAXPROCS`). You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:104-118

## go-06
Answer: About 5% faster on benchmarks, plus about 2% smaller binaries (Go 1.17). It was enabled for Linux, macOS and Windows on 64-bit x86: `linux/amd64`, `darwin/amd64` and `windows/amd64`.
Sources: doc/go1.17.md:371-381

## go-07
Answer: The prefix is `0b` or `0B`, for example `0b1011` (Go 1.13). Yes, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:37-44; doc/go1.13.md:51-57

## go-08
Answer: Since Go 1.24. A type alias can now be parameterized like a defined type. In 1.24 you can still turn it off with `GOEXPERIMENT=noaliastypeparams`, but that setting is removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. You set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and other runtime-managed memory, and it applies even when `GOGC=off`. Small limits (tens of MB or less) are less likely to be respected.
Sources: doc/go1.19.md:150-172; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on toolchain switching. The `toolchain` directive in go.mod suggests a toolchain. Its version can't be lower than the `go` directive's version, and it only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:47-60; ref/mod.md:629-634

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it for profile-guided optimization. Most programs improve by about 2–7%.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268

## go-12
Answer: By default, an `sql.DB` keeps two idle connections at any time. You can change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database system and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:9-12; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` carries no stability guarantees. Versions with a pre-release suffix are treated as unstable and have no compatibility requirements; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:73-78; ref/mod.md:130-133

## go-15
Answer: The go.mod lexical rules list these keywords: `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference also documents `toolchain` and `godebug` directives, so that keyword list is not complete.
Sources: ref/mod.md:381-416; ref/mod.md:629-634; ref/mod.md:654-677

## go-16
Answer: The go command tries the next entry in the `GOPROXY` list, and reports an error if no entries are left. This happens when no modules are found. If modules are found but none contains the package, it reports an error instead. When falling back between proxies, it only moves on after a 404 (Not Found) or 410 (Gone). Any other error status stops the fallback.
Sources: ref/mod.md:303-311; ref/mod.md:3713-3740

## go-17
Answer: 5 MiB, which is 50% of 10 MiB of work (8 MiB heap + 1 MiB stacks + 1 MiB globals). The formula is: target heap = live heap + (live heap + GC roots) × GOGC/100. So yes, the root set counts, but only as of Go 1.18. Before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init` followed by the module path. The tutorial uses `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. The default go command settings work for most fuzzing.
Sources: doc/security/fuzz/index.md:181-186

## go-20
Answer: NOT DOCUMENTED. Django and Ruby on Rails don't appear anywhere in the docs.
Sources: none

## go-21
Answer: NOT DOCUMENTED. Terraform, Ansible and provisioning don't appear anywhere in the docs.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The docs have nothing on machine learning or blockchain nodes; a search found no matching content.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide never states the default. It explains GOGC with examples at 100, 50 and 200, says you set it with the `GOGC` environment variable or `SetGCPercent`, and says `GOGC=off` turns the collector off.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The docs give no count. They only say the go command downloads public modules by default from proxy.golang.org, a public Google-run module mirror.
Sources: doc/modules/managing-dependencies.md:550-553; ref/mod.md:3507-3516