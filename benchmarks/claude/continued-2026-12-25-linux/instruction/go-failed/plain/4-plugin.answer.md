## go-01
Answer: No. Go has no ternary operator (`?:`). Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left `?:` out because they had seen it used too often to build hard-to-read expressions, and that the `if-else` form, though longer, is clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." For example, structure the program so that only one goroutine at a time is responsible for a given piece of data, and use goroutines and channels to coordinate. Effective Go adds that the rule can be taken too far: a reference count, for instance, may be better done with a mutex around an integer.
Sources: doc/faq.md:1297-1310; doc/effective_go.html:extracted-lines:1557-1559

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. The same release added `reflect.Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-937

## go-04
Answer: Not since Go 1.22. Starting in Go 1.22, loop variables are created anew for each iteration, so closures no longer share one variable. Before 1.22, each iteration used the same variable, so goroutine closures could all see its last value (e.g. printing `c, c, c`). The fix then was to pass the value as an argument or write `v := v` inside the loop. Go 1.21 offered this change only as a preview. In Go 1.22, `vet` stops reporting such captures in files that require Go 1.22 or newer.
Sources: doc/faq.md:1446-1518; doc/go1.22.md:133-143; doc/go1.21.md:115-119

## go-05
Answer: This applies from Go 1.25. On Linux, the runtime looks at the CPU bandwidth limit of the cgroup the process runs in. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. On all OSes, the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes. In Kubernetes, the cgroup limit generally matches the "CPU limit" option; the "CPU requests" option is ignored. Both behaviours turn off if you set `GOMAXPROCS` yourself (environment variable or `runtime.GOMAXPROCS`). You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:94-121

## go-06
Answer: It came in Go 1.17. Benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled on Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-383

## go-07
Answer: Use the prefix `0b` or `0B` (e.g. `0b1011`). Yes, digits can be grouped: since Go 1.13, underscores can separate the digits of any number literal (e.g. `0b_1010_0110`, `1_000_000`). An underscore may go between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. Go 1.23 had only a preview, enabled with `GOEXPERIMENT=aliastypeparams` and not working across package boundaries. In 1.24 the feature can still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting was to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:38-41

## go-09
Answer: Go 1.19 introduced the soft memory limit. The environment variable is `GOMEMLIMIT`; you can also use `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages, and it is respected even when `GOGC=off`.
Sources: doc/go1.19.md:147-166; doc/gc-guide.html:extracted-lines:139

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which turns on toolchain switching. In standard toolchains this value is set in `$GOROOT/go.env`. If that file is missing or does not set a value, the go command assumes `local`. The `toolchain` directive in go.mod sets a suggested minimum toolchain, which may be newer than the `go` line. It only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:47-60; doc/toolchain.md:205-214; doc/go1.21.md:155-176; ref/mod.md:629-650

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`, and the go command looks for a file named `default.pgo` in the main package's directory and uses it if present. `-pgo=off` turns PGO off. You can also pass a profile path directly, e.g. `-pgo=/tmp/foo.pprof`. In Go 1.20, PGO was a preview and you had to opt in.
Sources: doc/go1.21.md:178-187; doc/go1.21.md:260-268; doc/pgo.md:61-65; doc/go1.20.md:151-161

## go-12
Answer: By default, an `sql.DB` keeps two idle connections. You can change this with `DB.SetMaxIdleConns`. By default an idle connection stays in the pool until it is needed again; `DB.SetConnMaxIdleTime` can close idle connections after a set time.
Sources: doc/database/manage-connections.md:45-67

## go-13
Answer: No. Placeholders depend on the database and driver. The examples use `?`, but the pq driver for Postgres uses `$1` instead.
Sources: doc/database/sql-injection.md:10-25; doc/database/querying.md:59-62

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks an alpha or beta milestone and carries no stability guarantees. Versions with a pre-release suffix are treated as unstable and do not have to be compatible; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:70-83; doc/modules/version-numbers.md:146-149; ref/mod.md:130-133

## go-15
Answer: The lexical-elements section lists these keywords: `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference also documents a separate `toolchain` directive for go.mod. A keyword can be factored out of adjacent lines to form a block.
Sources: ref/mod.md:395-401; ref/mod.md:337-356; ref/mod.md:629-650

## go-16
Answer: It moves on to the next entry in `GOPROXY`, but how depends on the separator. After a comma, it falls back only when the proxy answers 404 (Not Found) or 410 (Gone); any other error is terminal. After a pipe (`|`), it falls back after any error, including timeouts. The default is `https://proxy.golang.org,direct`: the go command tries the Google-run module mirror first and connects directly if the mirror does not have the module.
Sources: ref/mod.md:4467-4509; ref/mod.md:2895-2906

## go-17
Answer: 5 MiB. The formula is target heap = live heap + (live heap + GC roots) × GOGC/100. Here the work is 8 + 1 + 1 = 10 MiB, and 50% of that is 5 MiB. Yes, the root set counts, but only as of Go 1.18; before that, GOGC counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:93-103

## go-18
Answer: `go mod init`, given the module path. The tutorial runs `go mod init example/hello`, which prints `go: creating new go.mod: module example/hello`.
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`; the tutorial uses `-fuzz=Fuzz`. By default it runs until it finds a failing input or you cancel it (e.g. Ctrl^C). Other options include `-fuzztime` and `-fuzzminimizetime`.
Sources: doc/security/fuzz/index.md:95-102; doc/security/fuzz/index.md:179-191; doc/tutorial/fuzz.md:304-306; doc/go1.18.md:366-381

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django or Ruby on Rails; the module layout guide only says server projects vary a lot (deployments, containerization and so on) and limits its advice to the Go code.
Sources: doc/modules/layout.md:253-259; doc/faq.md:1370-1404

## go-21
Answer: NOT DOCUMENTED. The documents do not mention Terraform, Ansible or provisioning infrastructure.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents say nothing about training machine learning models or running blockchain nodes in Go.
Sources: doc/faq.md:2048-2057

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC, which you set with the `GOGC` environment variable or `SetGCPercent` and turn off with `GOGC=off`, and its examples use values like 100. It never says what the default value is.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as the public, Google-run module mirror that the go command uses by default, but they give no count of the modules it serves.
Sources: ref/mod.md:4467-4509; ref/mod.md:3507-3516; doc/modules/managing-dependencies.md:548-558
