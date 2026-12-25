## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left `?:` out because it was often used to build hard-to-read expressions, and the `if-else` form, though longer, is clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." Shared values are passed around on channels, so only one goroutine has access to a value at a time. Effective Go adds that this can be taken too far: a reference count may be best done with a mutex around an integer. Using channels to control access is the recommended high-level approach.
Sources: doc/faq.md:1297-1312; doc/effective_go.html:extracted-lines:1549-1559

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map, and on a slice it zeroes all elements. The same release added the matching `reflect.Value.Clear` method.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-937

## go-04
Answer: Not since Go 1.22. Before 1.22, every iteration used the same variable, so all the closures shared it. Go 1.22 creates loop variables anew for each iteration, which removes the problem. For files that require Go 1.22 or newer, `vet` no longer reports these references. Go 1.21 only had a preview of the change, which you could try through the LoopvarExperiment.
Sources: doc/faq.md:1446-1518; doc/go1.22.md:133-143; doc/go1.21.md:115-119

## go-05
Answer: As of Go 1.25 on Linux, the runtime reads the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit; in Kubernetes this cgroup limit generally corresponds to the "CPU limit" option. On all OSes, the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes. The "CPU requests" option is ignored. Both behaviours turn off if you set `GOMAXPROCS` yourself (environment variable or `runtime.GOMAXPROCS`). You can also disable them with GODEBUG `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:94-121

## go-06
Answer: Go 1.17 introduced the register-based calling convention. Benchmarks showed about 5% better performance and about 2% smaller binaries. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`). Go 1.18 extended it to arm64, ppc64/ppc64le and amd64 on all operating systems, with typical gains of 10% or more on arm64 and ppc64. Go 1.19 added riscv64, also with about 10% or more.
Sources: doc/go1.17.md:371-381; doc/go1.18.md:472-483; doc/go1.19.md:64-67

## go-07
Answer: The prefix is `0b` or `0B`, for example `0b1011`. Since Go 1.13, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. Go 1.23 had only a preview behind `GOEXPERIMENT=aliastypeparams`. In 1.24 you can still turn the feature off with `GOEXPERIMENT=noaliastypeparams`, but that setting was to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:38-41

## go-09
Answer: Go 1.19 introduced the soft memory limit. You set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`.
Sources: doc/go1.19.md:147-166; doc/gc-guide.html:extracted-lines:139

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which is short for `local+auto` and turns on toolchain switching. In standard toolchains this default comes from `$GOROOT/go.env`. If that file is missing or doesn't set it, the go command assumes `local`. The `toolchain` directive in go.mod sets a suggested minimum toolchain, which may be newer than the `go` line's minimum. It only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:47-60; doc/toolchain.md:205-226; doc/go1.21.md:167-176; ref/mod.md:627-637

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`, so `go build` looks for a pprof CPU profile named `default.pgo` in the main package's directory and uses it if present. You can pass a different profile with `-pgo=/path`, or disable PGO with `-pgo=off`. Before Go 1.21 the default was `-pgo=off`.
Sources: doc/pgo.md:55-71; doc/go1.21.md:178-189; doc/go1.21.md:260-268

## go-12
Answer: Two. By default an `sql.DB` keeps two idle connections at any given moment. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the DBMS and driver. Many examples use `?`, but the pq driver for Postgres uses `$1` instead.
Sources: doc/database/sql-injection.md:10-25; doc/database/querying.md:59-62

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` carries no stability guarantees. Versions with a pre-release suffix count as unstable and have no compatibility requirements; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:70-79; ref/mod.md:130-133

## go-15
Answer: The lexical section of the Go Modules Reference lists `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference and the go.mod reference also document a `toolchain` directive.
Sources: ref/mod.md:395-401; ref/mod.md:627-637; doc/modules/gomod-ref.md:219-227

## go-16
Answer: It tries the next entry in the `GOPROXY` list, and reports an error if no entries are left. A proxy signals that it doesn't have a module with 404 (Not Found) or 410 (Gone). After a comma, the go command falls back only on 404/410 and treats other errors as terminal. After a pipe, it falls back on any error, including timeouts. The default is `https://proxy.golang.org,direct`, which falls back to a direct connection when the mirror doesn't have the module.
Sources: ref/mod.md:310-316; ref/mod.md:4467-4509

## go-17
Answer: 5 MiB. The new-heap formula is (live heap + GC roots) × GOGC/100, so (8 + 1 + 1) MiB × 50% = 5 MiB. Yes, the root set (stacks and globals) counts, but only as of Go 1.18; before that, GOGC counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:99-103

## go-18
Answer: `go mod init`, given the module path. The tutorial uses `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`, for example `go test -fuzz=Fuzz` in the tutorial. By default it keeps running until it finds a failing input or you cancel it (Ctrl^C). Other flags include `-fuzztime` and `-fuzzminimizetime`.
Sources: doc/security/fuzz/index.md:95-102; doc/security/fuzz/index.md:181-186; doc/tutorial/fuzz.md:304-319; doc/go1.18.md:366-381

## go-20
Answer: NOT DOCUMENTED. The documents don't mention Django or Ruby on Rails; the only web-framework guidance is a tutorial on building a RESTful API with Go and Gin.
Sources: doc/tutorial/web-service-gin.md:1-35; doc/modules/layout.md:253-259

## go-21
Answer: NOT DOCUMENTED. The documents don't mention Terraform, Ansible or infrastructure provisioning.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents don't cover training machine-learning models or running blockchain nodes in Go.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC, gives examples at values 50, 100 and 200, and says it can be set with the `GOGC` variable or `SetGCPercent` (or `off`), but it doesn't state a default value.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as the default public Google-run module mirror, but give no count of the modules it serves.
Sources: ref/mod.md:3507-3516; doc/modules/managing-dependencies.md:548-553; ref/mod.md:4736-4739
