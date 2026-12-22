I found answers for 20 of the 24 questions. Four aren't in the documents: go-20, go-21, go-22 and go-24. go-23 counts as answered only partly, because the docs never call 100 the default.

## go-01
Answer: No. Go has no ternary operator, so `?:` doesn't exist. Use an `if expr { n = trueVal } else { n = falseVal }` statement instead. The designers left `?:` out because they had seen it used too often to create impenetrably complex expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." In other words, pass data between goroutines over channels.
Sources: doc/faq.md:1306-1310; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in, one of three new built-ins in that release. `clear` deletes all elements from a map. On a slice it zeroes all the elements. `reflect.Value.Clear` was added to match.
Sources: doc/go1.21.md:38-50; doc/go1.21.md:932-937

## go-04
Answer: Not since Go 1.22. Before that, the variables declared by a "for" loop were created once and updated on each iteration. In Go 1.22, each iteration creates new variables, to avoid accidental sharing bugs. The FAQ describes the older behaviour, where closures shared the variable, and its workaround: pass the variable as an argument to the closure.
Sources: doc/go1.22.md:30-32; doc/faq.md:1481-1494

## go-05
Answer: This applies from Go 1.25. On Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the lower limit. In Kubernetes, this limit generally corresponds to the "CPU limit" option. The "CPU requests" option is not considered. On all operating systems, the runtime also updates GOMAXPROCS periodically if the CPU count or the cgroup limit changes. Both behaviours are disabled if you set GOMAXPROCS yourself, either with the environment variable or with `runtime.GOMAXPROCS`. You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:94-121

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed performance improvements of about 5% and a typical binary size reduction of about 2%. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011`; this arrived in Go 1.13. Yes, digits can be grouped with underscores, as in `0b_1010_0110`. An underscore may appear between any two digits, or between the literal prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. A type alias may now be parameterized like a defined type. For now you can disable the feature with `GOEXPERIMENT=noaliastypeparams`, but that setting will be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. You set it with the `GOMEMLIMIT` environment variable, or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other runtime-managed memory. It is respected even when `GOGC=off`.
Sources: doc/go1.19.md:150-166

## go-10
Answer: The default `GOTOOLCHAIN` setting is `auto`, which turns on automatic toolchain switching. The `toolchain` directive in go.mod sets a suggested minimum toolchain. This may be newer than the strict `go` minimum, and it takes precedence over the `go` line when choosing a toolchain.
Sources: doc/toolchain.md:35-53; doc/go1.21.md:167-176

## go-11
Answer: Yes, from Go 1.21. The `-pgo` flag defaults to `-pgo=auto`. In that mode the go command looks for a file named `default.pgo` in the main package's directory and uses it if present. `-pgo=off` turns it off. In Go 1.20, PGO was a preview, and `-pgo=auto` needed a single main package on the command line; Go 1.21 removed that restriction.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268; doc/go1.20.md:151-162

## go-12
Answer: By default, an `sql.DB` keeps two idle connections at any given moment. You can change this with `DB.SetMaxIdleConns`. Raising the limit can avoid frequent reconnects in programs with a lot of parallelism.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders vary by database system and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:10-24; doc/database/querying.md:59-62

## go-14
Answer: No. A pre-release version, such as alpha or beta (for example `vx.x.x-beta.2`), carries no stability guarantees.
Sources: doc/modules/version-numbers.md:146-149; doc/modules/release-workflow.md:99-104

## go-15
Answer: The two parts of the reference disagree:
- **Lexical section:** it lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`.
- **Grammar:** it also includes `tool` and `ignore` directives.
- **Go 1.21 release notes:** these add a `toolchain` directive as well.

Sources: ref/mod.md:381-399; ref/mod.md:471-485; doc/go1.21.md:174-175

## go-16
Answer: `GOPROXY` lists proxies, and the go command tries them in order until it gets a successful response or a terminal error. A 404 (Not Found) or 410 (Gone) means the module isn't on that server. If the URLs are separated by a comma, the go command falls back to the next URL only after a 404 or 410; any other error is terminal. If they are separated by a pipe, it falls back to the next source after any error.
Sources: ref/mod.md:4466-4480

## go-17
Answer: 5 MiB. The new heap memory is (live heap + GC roots) × GOGC/100 = (8 + 1 + 1) × 50% = 5 MiB. So yes, the root set (goroutine stacks and global pointers) counts, but only as of Go 1.18. Before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example/hello`. It prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz=FuzzTestName`. The `-fuzz` value is a regular expression that must match a single fuzz test, and the tutorial uses `go test -fuzz=Fuzz`. A plain `go test` runs the fuzz test like a unit test against only the seed corpus. With `-fuzz`, all other tests in the package run first. Fuzzing can run indefinitely if it finds no errors, so you decide how long to run it. Fuzz tests must be in `*_test.go` files. Fuzzing should run on a platform that supports coverage instrumentation, currently AMD64 and ARM64.
Sources: doc/security/fuzz/index.md:72-93; doc/security/fuzz/index.md:43; doc/tutorial/fuzz.md:293-310

## go-20
Answer: NOT DOCUMENTED. Neither Django nor Ruby on Rails appears anywhere in the documents.
Sources: none

## go-21
Answer: NOT DOCUMENTED. Neither Terraform nor Ansible appears anywhere in the documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents don't mention blockchain, and they say nothing about training machine learning models.
Sources: none

## go-23
Answer: The documents never call any value the default. The GC guide uses GOGC=100 as its baseline example, for instance "42 MiB for a GOGC of 100". It says GOGC can be set with the `GOGC` environment variable or `debug.SetGCPercent`, and turned off with `GOGC=off`.
Sources: doc/gc-guide.html:extracted-lines:93-157

## go-24
Answer: NOT DOCUMENTED. The documents only say that the go command downloads public modules by default from proxy.golang.org, a public Google-run module mirror; they give no count of modules.
Sources: doc/modules/managing-dependencies.md:550-553; ref/mod.md:3511-3514