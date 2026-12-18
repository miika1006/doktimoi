Searches are finished. Of the 24 questions, 19 are answered from the docs and 5 are marked not documented (go-20 to go-24).

## go-01
Answer: No. Go has no ternary operator (`?:`). Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left `?:` out because it was often used to build very hard-to-read expressions. The longer `if-else` form is clearer, and a language needs only one conditional control flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/faq.md:1306; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map and sets all elements of a slice to zero. The same release added the matching `reflect.Value.Clear` method.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-938

## go-04
Answer: Not since Go 1.22. Before 1.22, a "for" loop's variables were created once and updated on each iteration, so closures shared them. In Go 1.22, each iteration creates new variables, which avoids accidental sharing bugs. The transition support tooling works the same way it did in Go 1.21.
Sources: doc/go1.22.md:26-33; doc/faq.md:1446-1454, 1515-1518

## go-05
Answer: Starting with Go 1.25, on Linux, the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. Before 1.25, the default was `runtime.NumCPU`. In Kubernetes, the cgroup limit usually corresponds to the "CPU limit" option. The "CPU requests" option is ignored. On all operating systems, the runtime also updates `GOMAXPROCS` periodically if the number of CPUs or the cgroup limit changes.
Sources: doc/go1.25.md:100-112

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`). Calling between Go and assembly can add a very small overhead through adapter functions.
Sources: doc/go1.17.md:373-403

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011`; this arrived in Go 1.13. Digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:37-40, 54-57

## go-08
Answer: Since Go 1.24. A type alias can now be parameterized like a defined type. In 1.24 the feature can still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting is due to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19. Set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and other memory the runtime manages. It still applies when `GOGC=off`.
Sources: doc/go1.19.md:150-162; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on toolchain switching. The form `<name>+auto` sets the starting default toolchain, and `go env -w` can change the setting. The `toolchain` directive in go.mod suggests a minimum toolchain, which may be newer than the strict `go` minimum. If there is no `toolchain` line, `go 1.21.0` is read as if it said `toolchain go1.21.0`.
Sources: doc/toolchain.md:47-60, 145-146; doc/go1.21.md:167-176

## go-11
Answer: Yes, from Go 1.21. The `-pgo` flag defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it for that program. PGO was a preview in Go 1.20.
Sources: doc/go1.21.md:180-186, 260-268

## go-12
Answer: Two idle connections by default. `DB.SetMaxIdleConns` changes the limit.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database system and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:9-12; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` signals a milestone like alpha or beta and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:73-75, 146-149; doc/modules/release-workflow.md:99-101

## go-15
Answer: `module`, `go`, `require`, `replace`, `exclude` and `retract`.
Sources: ref/mod.md:397-398

## go-16
Answer: The go command tries each proxy in `GOPROXY` in order until it gets a success or a terminal error. A 404 (Not Found) or 410 (Gone) means the module isn't on that server. If the URL is followed by a comma, the command falls back to the next URL after a 404 or 410, and treats any other error as terminal. The default is `https://proxy.golang.org,direct`.
Sources: ref/mod.md:4463-4479; ref/mod.md:3713-3740; ref/mod.md:3868-3877

## go-17
Answer: 5 MiB, which is 50% of 10 MiB of work (8 MiB heap + 1 MiB stacks + 1 MiB globals). Yes, the root set counts: the formula is target = live heap + (live heap + GC roots) × GOGC/100. Roots have counted only since Go 1.18; before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example/hello`. It prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz=FuzzTestName`, giving a regex that matches a single fuzz test. Plain `go test` runs it as a unit test against the seed corpus only. By default, the package's other tests run first. Fuzzing continues until it finds a failing input or you cancel it, for example with Ctrl-C. It should run on a platform that supports coverage instrumentation, currently AMD64 and ARM64. To re-run a failing input, use `go test -run=FuzzFoo/<id>`.
Sources: doc/security/fuzz/index.md:74-93, 97-106, 162-171

## go-20
Answer: NOT DOCUMENTED. The docs don't mention Django or Rails; the only web-service material is a tutorial on building a RESTful API with Go and the Gin framework.
Sources: doc/tutorial/web-service-gin.md:6-35; doc/faq.md:202-219

## go-21
Answer: NOT DOCUMENTED. A search for Terraform and Ansible found no source containing either term.
Sources: none

## go-22
Answer: NOT DOCUMENTED. A search for machine learning and blockchain found nothing relevant.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide says GOGC is set with the `GOGC` environment variable or `SetGCPercent`, and `GOGC=off` disables collection. Its examples use GOGC values of 100, 50 and 200, but it never says which value is the default.
Sources: doc/gc-guide.html:extracted-lines:93-107, 109-119

## go-24
Answer: NOT DOCUMENTED. The docs say the default `GOPROXY` points to the public Google-run proxy `https://proxy.golang.org`, but they give no count of modules it serves.
Sources: ref/mod.md:3868-3877; doc/modules/managing-dependencies.md:560-568