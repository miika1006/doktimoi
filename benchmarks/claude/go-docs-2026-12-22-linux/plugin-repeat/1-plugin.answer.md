Questions go-20 to go-24 are not answered by the documents; the other 19 are, all through the doktimoi index.

## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an if/else instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they saw it used too often to build hard-to-read expressions; the if/else form is longer but clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." In other words, pass data between goroutines over channels rather than sharing variables.
Sources: doc/faq.md:1306-1310; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in. On a map it deletes all elements; on a slice it zeroes all elements (it does not delete them). `reflect.Value.Clear` was added to match.
Sources: doc/go1.21.md:38, 46-50, 932-937

## go-04
Answer: No, not since Go 1.22. Before then, the variables declared by a "for" loop were created once and updated on each iteration, so closures shared them. In Go 1.22, each iteration creates new variables, which avoids accidental sharing bugs. For older behaviour, the FAQ's fix is to pass the variable to the closure as an argument.
Sources: doc/go1.22.md:30-32; doc/faq.md:1481-1494

## go-05
Answer: This is new in Go 1.25. On Linux, the runtime reads the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the limit. In Kubernetes this usually corresponds to the "CPU limit" option. The "CPU requests" option is not considered. On all OSes, the runtime also periodically updates `GOMAXPROCS` when the CPU count or cgroup limit changes. Both behaviours turn off if `GOMAXPROCS` is set manually (environment variable or `runtime.GOMAXPROCS`). They can also be disabled with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:104-121

## go-06
Answer: In Go 1.17, benchmarks showed about 5% better performance and about 2% smaller binaries. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:373-381

## go-07
Answer: Use the prefix `0b` or `0B` (for example `0b1011`); this arrived in Go 1.13. Yes, digits can be grouped with underscores, e.g. `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-44, 51-57

## go-08
Answer: Since Go 1.24. A type alias can now be parameterized like a defined type. In 1.24 the feature can still be disabled with `GOEXPERIMENT=noaliastypeparams`, but that setting is to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable or `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`.
Sources: doc/go1.19.md:150-166; doc/gc-guide.html:extracted-lines:109-175

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which enables toolchain switching. The `<name>+auto` form, e.g. `go1.21.3+auto`, sets the starting default. The `toolchain` directive in go.mod suggests a minimum toolchain, which may be newer than the strict `go` minimum. If there is no `toolchain` line, `go 1.21.0` is read as if it were `toolchain go1.21.0`.
Sources: doc/toolchain.md:47-60, 145-146; doc/go1.21.md:167-176

## go-11
Answer: Yes, from Go 1.21. `go build` defaults to `-pgo=auto`, which looks for a profile named `default.pgo` in the main package's directory and uses it if present. `-pgo=off` disables PGO, and `-pgo=/path/to/profile` uses a specific profile. Before Go 1.21 the default was `-pgo=off`.
Sources: doc/pgo.md:55-71; doc/go1.21.md:260-268; doc/go1.20.md:151-162

## go-12
Answer: Two idle connections. You can change the limit with `DB.SetMaxIdleConns`. Raising it can avoid frequent reconnects in programs with a lot of parallelism.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database system and driver. The examples use `?`, but the pq driver for Postgres uses `$1` instead.
Sources: doc/database/sql-injection.md:23-25; doc/database/querying.md:59-62

## go-14
Answer: No. A pre-release version (for example `vx.x.x-beta.2`) marks an alpha or beta milestone and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:73-79, 148-149; doc/modules/release-workflow.md:99-101

## go-15
Answer: According to the go.mod grammar, the directives are `module`, `go`, `tool`, `ignore`, `require`, `exclude`, `replace` and `retract`. Separately, the Go 1.21 release notes and the toolchain guide also describe a `toolchain` directive.
Sources: ref/mod.md:471-495; doc/go1.21.md:167-176

## go-16
Answer: It depends on the separator after that proxy's URL in `GOPROXY`:
- **Comma (`,`):** the go command moves to the next proxy only after a 404 (Not Found) or 410 (Gone) response. Any other error stops the lookup.
- **Pipe (`|`):** it moves to the next source after any error, including timeouts.

The default is `https://proxy.golang.org,direct`.
Sources: ref/mod.md:4470-4481; doc/go1.15.md:102-111

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 MiB heap + 1 MiB stacks + 1 MiB globals). Yes, the root set counts: target heap = live heap + (live heap + GC roots) × GOGC/100. This has been true only since Go 1.18; before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init`, given the module path. The tutorial runs `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. The tutorial runs `FuzzReverse` with `go test` and the `-fuzz` flag set to `Fuzz`. The default go command settings should work for most fuzzing.
Sources: doc/security/fuzz/index.md:181-186; doc/tutorial/fuzz.md:304-319

## go-20
Answer: NOT DOCUMENTED. Django and Ruby on Rails are not mentioned. The closest material is a tutorial on writing a RESTful web service with Go and the Gin framework.
Sources: doc/tutorial/web-service-gin.md:6-35; doc/faq.md:202-219

## go-21
Answer: NOT DOCUMENTED. Terraform, Ansible and provisioning are not mentioned. The FAQ only notes that Docker and Kubernetes are cloud infrastructure projects written in Go.
Sources: doc/faq.md:202-219

## go-22
Answer: NOT DOCUMENTED. Searches turned up nothing on machine learning or blockchain nodes; only general pointers to Go learning resources.
Sources: doc/index.html:extracted-lines:273-277

## go-23
Answer: NOT DOCUMENTED. The GC guide says GOGC can be set with the `GOGC` environment variable or `SetGCPercent`, or turned off with `GOGC=off`, and uses 100 in its examples. It never says 100 is the default.
Sources: doc/gc-guide.html:extracted-lines:93-175

## go-24
Answer: NOT DOCUMENTED. The documents say the go command downloads public modules from the Go module mirror, proxy.golang.org, by default, but give no count of modules.
Sources: ref/mod.md:3507-3516; doc/modules/managing-dependencies.md:550-553