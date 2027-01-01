## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says `?:` was left out because it is often used to build hard-to-read expressions, and the longer `if-else` form is clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values over channels so that only one goroutine can access a value at any given time. Effective Go adds that this can be taken too far: a reference count, for example, may be better done with a mutex around an integer variable.
Sources: doc/faq.md:1297-1310; doc/effective_go.html:extracted-lines:1549-1559

## go-03
Answer: Go 1.21 added the `clear` built-in. On a map it deletes all elements; on a slice it sets all elements to their zero value. Go 1.21 also added the matching `reflect.Value.Clear` method.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-937

## go-04
Answer: Not since Go 1.22. Each loop iteration now creates new variables, so closures no longer share one variable. Before Go 1.22, every iteration used the same variable, and the workarounds were to pass it to the closure as an argument or to write `v := v` inside the loop. From Go 1.22, `vet` no longer reports these references in files that require Go 1.22 or newer.
Sources: doc/go1.22.md:30-32; doc/go1.22.md:129-143; doc/faq.md:1472-1518

## go-05
Answer: On Linux, the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. On all operating systems, the runtime also updates `GOMAXPROCS` periodically when the CPU count or the cgroup limit changes. In Kubernetes, the cgroup limit usually corresponds to the "CPU limit" option; the "CPU requests" option is ignored. Both behaviours turn off if you set `GOMAXPROCS` yourself (environment variable or `runtime.GOMAXPROCS`). They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`. This is described in the Go 1.25 release notes.
Sources: doc/go1.25.md:94-121

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled only for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-383

## go-07
Answer: Use the prefix `0b` or `0B`, as in `0b1011`. Yes, digits can be grouped with underscores, as in `0b_1010_0110` or `1_000_000`. An underscore may go between any two digits, or between the prefix and the first digit. Both features arrived in Go 1.13.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. Go 1.23 had only a preview behind `GOEXPERIMENT=aliastypeparams`. In Go 1.24 the feature could still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting was to be removed in Go 1.25. Starting with Go 1.28, declaring a generic type alias requires language version Go 1.24 or later.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:38-41; doc/go1.28.md:110-119

## go-09
Answer: Go 1.19 introduced it. Set it with the `GOMEMLIMIT` environment variable, or with `runtime/debug.SetMemoryLimit`. The limit applies even when `GOGC=off`.
Sources: doc/go1.19.md:147-166; doc/gc-guide.html:extracted-lines:139-143

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which standard toolchains set in `$GOROOT/go.env`. If that file is missing or sets no default, the `go` command assumes `local`. The `toolchain` directive in go.mod suggests a toolchain. Its version cannot be lower than the `go` directive, and it only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:47-60; doc/toolchain.md:205-214; ref/mod.md:627-634

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`, so the `go` command uses a file named `default.pgo` in the main package's directory if one exists. `-pgo=off` turns PGO off, and `-pgo=<path>` points to a different profile. In Go 1.20, PGO was only a preview and you had to enable it yourself.
Sources: doc/go1.21.md:178-186; doc/go1.21.md:260-268; doc/pgo.md:61-65; doc/go1.20.md:151-161

## go-12
Answer: Two idle connections by default. `DB.SetMaxIdleConns` changes the limit.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database system and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks an alpha or beta milestone and "carries no stability guarantees." Versions with a pre-release suffix are unstable and have no compatibility requirements; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:74-79; ref/mod.md:130-133

## go-15
Answer: The lexical-elements section lists these keywords: `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference also has sections for other go.mod directives: `toolchain`, `godebug`, `tool` (since Go 1.24) and `ignore`.
Sources: ref/mod.md:397-398; ref/mod.md:627-634; ref/mod.md:652-659; ref/mod.md:725-729; ref/mod.md:754-758

## go-16
Answer: It asks each proxy in `GOPROXY` in turn for every module path that might contain the package. If the first proxy finds no module, the `go` command tries the next entry in the list; if no entries are left, it reports an error. With comma separators, it only falls back after a 404 (Not Found) or 410 (Gone); any other error or an unreachable proxy stops the search. With pipe separators, it falls back after any error. If a proxy finds modules but none contain the package, the `go` command reports an error.
Sources: ref/mod.md:303-311; ref/mod.md:4468-4485; doc/go1.13.md:150-159

## go-17
Answer: 5 MiB. The amount of GC work is 10 MiB (8 + 1 + 1), and GOGC 50 allows 50% of that. Yes, the root set (stacks and globals) counts: target heap = live heap + (live heap + GC roots) × GOGC/100. The root set has been included only since Go 1.18; before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-103

## go-18
Answer: `go mod init` followed by the module path. The tutorial uses `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`; the tutorial uses `go test -fuzz=Fuzz`. By default, fuzzing runs until it finds a failing input or you stop it (for example with Ctrl^C). Other flags include `-fuzztime` and `-fuzzminimizetime`.
Sources: doc/security/fuzz/index.md:95-102; doc/security/fuzz/index.md:179-186; doc/tutorial/fuzz.md:304-306; doc/go1.18.md:366-381

## go-20
Answer: NOT DOCUMENTED. Neither Django nor Ruby on Rails appears anywhere in the documents; the project-layout guide only mentions deployments and containerization in general terms for server projects.
Sources: doc/modules/layout.md:253-259

## go-21
Answer: NOT DOCUMENTED. Neither Terraform, Ansible nor infrastructure provisioning appears anywhere in the documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents contain nothing on training machine learning models or running blockchain nodes in Go.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains that GOGC is set with the `GOGC` environment variable or `debug.SetGCPercent`, and that `GOGC=off` turns the GC off. Its examples use a GOGC of 100, but it never calls any value the default.
Sources: doc/gc-guide.html:extracted-lines:93-157

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as the default public, Google-run module mirror, but give no count of the modules it serves.
Sources: doc/modules/managing-dependencies.md:548-572; ref/mod.md:3507-3516; ref/mod.md:3868-3877