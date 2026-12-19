Most questions are now covered. I couldn't find a stated GOGC default or how many modules the public proxy serves, and the docs have nothing on Q20–22, so I'm writing the answers.

## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." In other words, pass data between goroutines over channels rather than sharing variables.
Sources: doc/effective_go.html:extracted-lines:1549-1561; doc/faq.md:1306

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map, and on a slice it sets every element to zero (it does not delete them). The same release added `reflect.Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-938

## go-04
Answer: Not since Go 1.22. Before that, `for`-loop variables were created once and updated on each iteration, so closures shared them. The FAQ's workaround was to pass the variable to the closure as an argument. From Go 1.22, each iteration creates new variables, which avoids accidental sharing. The new rule applies to files that require Go 1.22 or newer, through go.mod or a per-file build constraint. `vet` no longer reports these captures in such files.
Sources: doc/go1.22.md:26-34; doc/go1.22.md:129-143; doc/faq.md:1481-1494

## go-05
Answer: Since Go 1.25, on Linux the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the limit. In Kubernetes this usually matches the "CPU limit" option. The "CPU requests" option is ignored. On all OSes the runtime also updates GOMAXPROCS periodically when the CPU count or the cgroup limit changes. Both behaviours turn off if you set GOMAXPROCS yourself (environment variable or `runtime.GOMAXPROCS`). You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:104-118

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed about 5% better performance and about 2% smaller binaries. It was enabled for Linux, macOS and Windows on 64-bit x86 only (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: The prefix is `0b` or `0B`, for example `0b1011`. Since Go 1.13, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:37-44; doc/go1.13.md:51-57

## go-08
Answer: Go 1.24. A type alias can now be parameterized like a defined type. In 1.24 the feature can still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting was due to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 added the soft memory limit. You set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages. It works alongside GOGC and is still respected when `GOGC=off`.
Sources: doc/go1.19.md:150-166

## go-10
Answer: The default `GOTOOLCHAIN` setting is `auto`, which turns on automatic toolchain switching. The `toolchain` directive in go.mod (or go.work) suggests a minimum toolchain, which may be newer than the strict minimum set by the `go` line. If there is no `toolchain` line, it is treated as `toolchain goV`, where V is the version on the `go` line.
Sources: doc/toolchain.md:47-60; doc/toolchain.md:134-149; doc/go1.21.md:167-176

## go-11
Answer: Yes, since Go 1.21. The `-pgo` build flag defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it to build that program with PGO. Go 1.20 had PGO only as a preview.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268

## go-12
Answer: Two. By default an `sql.DB` keeps two idle connections at any given moment. You can change the limit with `DB.SetMaxIdleConns`. Raising it can avoid frequent reconnects in programs with a lot of parallelism.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Parameter placeholders depend on the database and driver. For example, the pq driver for Postgres needs a placeholder like `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:5-12; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` is an alpha or beta milestone and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:146-149; doc/modules/release-workflow.md:99-101

## go-15
Answer: The modules reference lists these keywords: `module`, `go`, `require`, `replace`, `exclude` and `retract`. The toolchain docs also describe a `toolchain` line in go.mod.
Sources: ref/mod.md:397-398; doc/toolchain.md:134-136

## go-16
Answer: It depends on the separator after that proxy in the `GOPROXY` list. After a comma, the go command moves on to the next source only if the proxy returns 404 (Not Found) or 410 (Gone). After a pipe (`|`), it moves on after any error, including timeouts. The default `GOPROXY=https://proxy.golang.org,direct` tries proxy.golang.org first and falls back to a direct connection to the repository on a 404 or 410. Any other error status is printed and does not trigger a fallback.
Sources: ref/mod.md:2895-2906; ref/mod.md:3755-3759; ref/mod.md:3931-3935

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of GC work (8 MiB live heap + 2 MiB of roots). The formula is: target heap = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set counts, but only as of Go 1.18. Before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test` with the `-fuzz` flag and a regex that matches a single fuzz test, for example `go test -fuzz=Fuzz` or `go test -fuzz=FuzzTestName`. Plain `go test` (or `go test -run=FuzzReverse`) runs only the seed corpus, like a unit test. When fuzzing, the package's other tests run first. Fuzzing continues until it finds a failing input, unless you set `-fuzztime`. Otherwise it runs forever and you stop it with Ctrl-C. Fuzzing should run on a platform with coverage instrumentation (currently AMD64 and ARM64).
Sources: doc/security/fuzz/index.md:74-93; doc/tutorial/fuzz.md:293-310; doc/tutorial/fuzz.md:676-679

## go-20
Answer: NOT DOCUMENTED. Searches for Django, Ruby on Rails and deployment found nothing on these frameworks.
Sources: none

## go-21
Answer: NOT DOCUMENTED. Terraform, Ansible and provisioning do not appear in any indexed document.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The docs mention neither machine-learning training nor blockchain nodes; "learning" appears only in links to Go learning resources.
Sources: doc/index.html:extracted-lines:273-277

## go-23
Answer: NOT DOCUMENTED. The GC guide uses GOGC=100 in its examples and explains `GOGC=off`, but never says what the default value is.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The docs say proxy.golang.org is the default Go module mirror for public modules, but give no count of modules served.
Sources: ref/mod.md:3507-3516; ref/mod.md:3868-3877