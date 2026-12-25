## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers had seen `?:` used too often to build impenetrably complex expressions, and that a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values around on channels so that only one goroutine is responsible for, or has access to, a piece of data at a time. The documents add that this can be taken too far: a reference count may be best done with a mutex around an integer variable. Large concurrent programs are likely to borrow from both approaches.
Sources: doc/faq.md:1297-1312; doc/effective_go.html:extracted-lines:1549-1559

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. `reflect.Value.Clear` is the matching reflection method.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-937

## go-04
Answer: No, not since Go 1.22. Before 1.22 every iteration used the same loop variable, so closures shared it (a program meant to print a, b, c could print c, c, c). The old workaround was to pass the variable as an argument or declare `v := v`. In Go 1.22 loop variables are created anew for each iteration. `vet` no longer reports this capture in files that require Go 1.22 or newer, whether through go.mod or a per-file build constraint. Go 1.21 offered this change only as a preview (LoopvarExperiment).
Sources: doc/faq.md:1446-1518; doc/go1.22.md:133-143; doc/go1.21.md:115-119

## go-05
Answer: This is the Go 1.25 behaviour. On Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, the default `GOMAXPROCS` is the lower limit. In Kubernetes this generally corresponds to the "CPU limit" option. On all OSes, the runtime also updates `GOMAXPROCS` periodically when the CPU count or the cgroup limit changes. The "CPU requests" option is ignored. Both behaviours are turned off if `GOMAXPROCS` is set manually through the environment variable or `runtime.GOMAXPROCS`. They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:94-121

## go-06
Answer: About 5% faster on benchmarks of representative Go packages and programs, with binaries typically about 2% smaller. This was Go 1.17, and it was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-383

## go-07
Answer: Use the prefix `0b` or `0B`, as in `0b1011`. Yes, digits can be grouped with underscores (since Go 1.13), for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. Go 1.23 had only a preview behind `GOEXPERIMENT=aliastypeparams`, which did not work across package boundaries. In 1.24 the feature can still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting was due to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:38-41

## go-09
Answer: Go 1.19 introduced it. The environment variable is `GOMEMLIMIT`; `runtime/debug.SetMemoryLimit` is the equivalent API. The limit is respected even when `GOGC=off`. The release notes say small limits may be unreliable (issue 52433), while limits of hundreds of megabytes or more are production-ready.
Sources: doc/go1.19.md:147-181; doc/gc-guide.html:extracted-lines:139-143

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which is short for `local+auto`. It is set in the standard `$GOROOT/go.env`; if that file is missing or sets nothing, the `go` command assumes `local`. The `go` line sets the minimum required Go version. The `toolchain` line sets a preferred toolchain and takes precedence over the `go` line when the toolchain is chosen. The question doesn't match either line exactly: `toolchain` is the one that "suggests" a toolchain, while `go` is the one that sets the minimum.
Sources: doc/toolchain.md:6-60; doc/toolchain.md:205-214

## go-11
Answer: Yes, since Go 1.21: `-pgo` defaults to `-pgo=auto`. The `go` command looks for a file named `default.pgo` in the main package's directory and uses it if present. You can pass a different path with `-pgo=/path`, or turn PGO off with `-pgo=off`. Before Go 1.21 the default was `-pgo=off`.
Sources: doc/go1.21.md:178-187; doc/pgo.md:55-71

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the DBMS and driver. The examples use `?`, but the pq driver for Postgres uses `$1` instead.
Sources: doc/database/sql-injection.md:10-25; doc/database/querying.md:59-62

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` carries no stability guarantees. Versions with a pre-release suffix are unstable and have no compatibility requirements; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:70-79; ref/mod.md:130-133

## go-15
Answer: `module`, `go`, `require`, `replace`, `exclude` and `retract`. A leading keyword can be factored out of adjacent lines to form a block.
Sources: ref/mod.md:395-401; ref/mod.md:337-356

## go-16
Answer: It tries the next entry in the `GOPROXY` list, and reports an error if no entries are left. What counts as "no module" depends on the separator. After a comma, the command falls back only on a 404 (Not Found) or 410 (Gone); any other error is terminal. After a pipe, it falls back on any error, including timeouts. The default is `https://proxy.golang.org,direct`, which falls back to a direct connection to the repository.
Sources: ref/mod.md:310-316; ref/mod.md:4467-4509

## go-17
Answer: 5 MiB. That is 50% of the 10 MiB of work (8 MiB heap + 1 MiB stacks + 1 MiB globals). The formula is target heap = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set counts, but only as of Go 1.18; before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-103

## go-18
Answer: `go mod init` with the module path, which in the tutorial is `go mod init example/hello`. It prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. The tutorial example is `-fuzz=Fuzz`. Fuzzing runs until a failing input is found or you cancel it (e.g. Ctrl^C). Other flags include `-fuzztime` and `-fuzzminimizetime`.
Sources: doc/security/fuzz/index.md:95-102; doc/security/fuzz/index.md:179-186; doc/tutorial/fuzz.md:304-306; doc/go1.18.md:366-381

## go-20
Answer: NOT DOCUMENTED. Django and Rails are not mentioned. The documents only touch on server projects (doc/modules/layout.md) and on memory limits for container deployments.
Sources: doc/faq.md:1370-1404; doc/modules/layout.md:253-259; doc/gc-guide.html:extracted-lines:189-205

## go-21
Answer: NOT DOCUMENTED. Terraform, Ansible and infrastructure provisioning do not appear anywhere in the documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents say nothing about machine-learning training or blockchain nodes.
Sources: doc/faq.md:2048-2057

## go-23
Answer: NOT DOCUMENTED. The GC guide explains how GOGC works and uses GOGC=100 in its examples. It says GOGC can be set with the `GOGC` environment variable or `SetGCPercent`, or turned off with `GOGC=off`, but never states the default value.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as a public, Google-run module mirror and the default `GOPROXY`, but give no count of the modules it serves.
Sources: ref/mod.md:4500-4509; doc/modules/managing-dependencies.md:548-568; doc/modules/developing.md:72-90
