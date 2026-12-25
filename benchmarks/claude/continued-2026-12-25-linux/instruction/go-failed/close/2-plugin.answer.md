## go-01
Answer: No. Go has no ternary `?:` operator. Write an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left `?:` out because it was often used to build hard-to-read expressions, and that the longer `if-else` form is clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." In practice, use goroutines and channels so that only one goroutine at a time is responsible for a given piece of data. Effective Go adds that this can be taken too far: reference counts, for example, may be better done with a mutex around an integer variable.
Sources: doc/faq.md:1297-1310; doc/effective_go.html:extracted-lines:1557-1559

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map and sets all elements of a slice to their zero value. The same release added the matching `reflect.Value.Clear` method.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-937

## go-04
Answer: Not since Go 1.22. Before 1.22, a "for" loop's variables were created once and updated on each iteration, so all closures shared one variable; the workaround was to pass the value as an argument or write `v := v`. From Go 1.22, each iteration creates new variables. `vet` no longer reports these references in files that require Go 1.22 or newer (set by go.mod or a per-file build constraint).
Sources: doc/go1.22.md:26-38; doc/go1.22.md:133-143; doc/faq.md:1446-1518

## go-05
Answer: From Go 1.25, on Linux, the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. On all OSes, the runtime also updates `GOMAXPROCS` periodically when the CPU count or the cgroup limit changes. In Kubernetes the cgroup limit generally corresponds to the "CPU limit" option; the "CPU requests" option is not considered. Both behaviours turn off if `GOMAXPROCS` is set by environment variable or `runtime.GOMAXPROCS`. They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`. Before 1.25, the default was the number of logical CPUs at startup.
Sources: doc/go1.25.md:94-121

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed performance improvements of about 5% and binaries about 2% smaller. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`). Calling assembly functions indirectly through a `func` value, or calling Go from assembly, can add a very small overhead because of adapter functions.
Sources: doc/go1.17.md:371-403

## go-07
Answer: Use the prefix `0b` or `0B` (e.g. `0b1011`), added in Go 1.13. Yes, digits can be grouped: since Go 1.13 any number literal may use underscores as separators, such as `1_000_000` or `0b_1010_0110`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24, where a type alias can be parameterized like a defined type. Go 1.23 only had preview support, enabled with `GOEXPERIMENT=aliastypeparams` and not usable across package boundaries. In 1.24 the feature can still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting is to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:38-41

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable or `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other runtime-managed memory, and it applies even when `GOGC=off`.
Sources: doc/go1.19.md:147-166; doc/gc-guide.html:extracted-lines:139

## go-10
Answer: The default `GOTOOLCHAIN` is `auto` (shorthand for `local+auto`), which turns on automatic toolchain switching. Standard toolchains set this in `$GOROOT/go.env`. If that file is missing or sets no default, the `go` command assumes `local`. The `toolchain` directive in go.mod suggests a minimum toolchain, which may be newer than the `go` line. It only takes effect in the main module, and only when the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:47-60; doc/toolchain.md:205-226; doc/go1.21.md:155-176; ref/mod.md:629-650

## go-11
Answer: Yes, since Go 1.21. The `-pgo` build flag defaults to `-pgo=auto`, which uses a file named `default.pgo` in the main package's directory if one is present. `-pgo=off` turns PGO off, and `-pgo=<path>` uses a different profile. In Go 1.20, PGO was a preview, and `-pgo=auto` required a single main package.
Sources: doc/go1.21.md:178-187; doc/go1.21.md:260-268; doc/pgo.md:61-65; doc/go1.20.md:151-161

## go-12
Answer: Two idle connections by default. You can change the limit with `DB.SetMaxIdleConns`; raising it can avoid frequent reconnects in highly parallel programs.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database and driver. For example, the code examples use `?`, but the pq driver for Postgres uses `$1`.
Sources: doc/database/sql-injection.md:10-25; doc/database/querying.md:59-62

## go-14
Answer: No. A pre-release such as `vx.x.x-beta.2` marks an alpha or beta milestone and carries no stability guarantees. Versions with a pre-release suffix are unstable and have no compatibility requirements; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:70-83; ref/mod.md:130-133

## go-15
Answer: The lexical-elements section lists `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference also documents a `toolchain` directive (e.g. `toolchain go1.21.0`), even though that list leaves it out. A keyword can be factored out of adjacent lines to form a block.
Sources: ref/mod.md:337-356; ref/mod.md:395-401; ref/mod.md:629-650

## go-16
Answer: `GOPROXY` is a list of proxy URLs that the `go` command tries in order, until one gives a successful response or a terminal error. A 404 (Not Found) or 410 (Gone) means the module isn't on that proxy. The separator after each URL controls what happens next:
- **Comma (`,`):** fall back to the next source only after a 404 or 410.
- **Pipe (`|`):** fall back after any error, including timeouts.

The default, `https://proxy.golang.org,direct`, falls back to a direct connection when the mirror lacks the module.
Sources: ref/mod.md:4466-4473; ref/mod.md:2895-2906; ref/mod.md:4502-4509

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 MiB heap + 1 MiB stacks + 1 MiB globals). So yes, the root set counts: target heap = live heap + (live heap + GC roots) × GOGC/100. Roots have been included only since Go 1.18; before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-103

## go-18
Answer: `go mod init` with the module name. The tutorial uses `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`; the tutorial uses `go test -fuzz=Fuzz`. By default, fuzzing runs until a failing input is found or you cancel it (e.g. Ctrl^C). Other flags include `-fuzztime` and `-fuzzminimizetime`.
Sources: doc/security/fuzz/index.md:95-100; doc/security/fuzz/index.md:179-186; doc/tutorial/fuzz.md:304-306; doc/go1.18.md:366-381

## go-20
Answer: NOT DOCUMENTED. The documents never mention Django or Ruby on Rails; the closest material is a tutorial on writing a RESTful web service with Go and Gin.
Sources: doc/tutorial/web-service-gin.md:1-12; doc/faq.md:1370-1404

## go-21
Answer: NOT DOCUMENTED. Searches found nothing about Terraform, Ansible or provisioning infrastructure.
Sources: none

## go-22
Answer: NOT DOCUMENTED. Searches for machine learning or blockchain found no relevant passage.
Sources: doc/faq.md:2048-2057

## go-23
Answer: NOT DOCUMENTED. The GC guide says GOGC is set with the `GOGC` environment variable or `SetGCPercent`, that `GOGC=off` turns the GC off, and gives examples with GOGC values of 100, 50 and 200, but it never states a default.
Sources: doc/gc-guide.html:extracted-lines:93-111; doc/gc-guide.html:extracted-lines:157

## go-24
Answer: NOT DOCUMENTED. The documents only say that by default the `go` command downloads public modules from proxy.golang.org, a Google-run mirror; they give no count of modules served.
Sources: doc/modules/managing-dependencies.md:548-553; ref/mod.md:3507-3516; doc/go1.13.md:18-30
