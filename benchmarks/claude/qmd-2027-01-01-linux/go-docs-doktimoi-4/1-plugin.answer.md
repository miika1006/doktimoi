## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left it out because they had seen it used too often to build impenetrably complex expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." For higher-level coordination, use goroutines and channels. For example, structure the program so that only one goroutine at a time is responsible for a particular piece of data.
Sources: doc/effective_go.html:extracted-lines:1557; doc/faq.md:1297-1306

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map, and on a slice it zeroes all the elements. The same release added `reflect.Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-937

## go-04
Answer: Not since Go 1.22. Before 1.22, every iteration used the same variable, so closures (for example, goroutines) shared it and could print `c, c, c`. The workaround was to pass the value as an argument or write `v := v`. Go 1.22 creates a new loop variable for each iteration. `vet` no longer reports this capture for files that require Go 1.22 or newer (set by go.mod or a build constraint).
Sources: doc/faq.md:1446-1518; doc/go1.22.md:133-143

## go-05
Answer: This is Go 1.25 behaviour:
- **Linux:** the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes, this limit usually corresponds to the "CPU limit" option.
- **All OSes:** the runtime periodically updates `GOMAXPROCS` if the CPU count or the cgroup limit changes.
- **Ignored setting:** the Kubernetes "CPU requests" option is not considered.

Both behaviours turn off automatically if you set `GOMAXPROCS` yourself (environment variable or `runtime.GOMAXPROCS`). You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:104-121

## go-06
Answer: In Go 1.17, benchmarks showed performance improvements of about 5% and binaries about 2% smaller. It was enabled only for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011` (Go 1.13). Yes, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may go between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24, where a type alias may be parameterized like a defined type. Go 1.23 had only preview support through `GOEXPERIMENT=aliastypeparams`. In 1.24 you can turn the feature off with `GOEXPERIMENT=noaliastypeparams`, but that setting is scheduled for removal in Go 1.25.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:38-41

## go-09
Answer: Go 1.19 introduced it. Set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages, and it is respected even with `GOGC=off`.
Sources: doc/go1.19.md:147-166; doc/gc-guide.html:extracted-lines:139

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which enables toolchain switching. Standard toolchains set it in `$GOROOT/go.env`; if that file is missing or sets no default, `local` is assumed. The `toolchain` directive in go.mod sets a suggested minimum toolchain, which may be newer than the strict `go` minimum. It only takes effect in the main module, and only when the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:47-60; doc/toolchain.md:205-214; doc/go1.21.md:133-176; ref/mod.md:627-634

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`, and the go command uses a file named `default.pgo` in the main package's directory if one is present. `-pgo=off` disables PGO, and you can also pass a profile path directly (`-pgo=/path`).
Sources: doc/go1.21.md:178-186; doc/go1.21.md:260-268; doc/pgo.md:61-65

## go-12
Answer: Two idle connections by default. You can change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the DBMS and driver. For example, the pq driver for Postgres takes `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release such as `vx.x.x-beta.2` is an alpha or beta milestone and carries no stability guarantees. Versions with a pre-release suffix are unstable and have no compatibility requirements; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:70-83; ref/mod.md:130-133

## go-15
Answer: The lexical-elements section lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. The documents are not fully consistent here:
- The grammar's `Directive` rule also includes `tool` and `ignore`.
- The reference separately documents `toolchain` and `godebug` directives.
Sources: ref/mod.md:381-400; ref/mod.md:471-485; ref/mod.md:627-659; ref/mod.md:727-758

## go-16
Answer: If no modules are found at an entry, the go command tries the next entry in the `GOPROXY` list, and reports an error when no entries are left. If modules are found but none contains the package, it reports an error. How it falls back depends on the separator:
- **Comma:** falls back only after a 404 or 410 response; other errors are terminal.
- **Pipe:** falls back after any error, including timeouts.

The default `https://proxy.golang.org,direct` falls back to a direct connection when the mirror does not have the module.
Sources: ref/mod.md:303-311; ref/mod.md:4467-4482; ref/mod.md:4502-4505

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (live heap plus roots). Yes, the root set counts: the target is Live heap + (Live heap + GC roots) × GOGC/100. GOGC has included the root set only since Go 1.18; before that it counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:99-103

## go-18
Answer: `go mod init` with the module name, for example `go mod init example/hello`. It prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`; the tutorial uses `go test -fuzz=Fuzz`. By default, fuzzing runs until a failing input is found or you cancel it (for example, Ctrl^C). Other settings are in the `cmd/go` docs.
Sources: doc/security/fuzz/index.md:95-100; doc/security/fuzz/index.md:179-189; doc/tutorial/fuzz.md:304-310

## go-20
Answer: NOT DOCUMENTED. Django, Ruby and Rails appear nowhere in the documents; the module layout guide only mentions deployments and containerization in general terms for server projects.
Sources: doc/modules/layout.md:253-259

## go-21
Answer: NOT DOCUMENTED. Terraform, Ansible and provisioning appear nowhere in the indexed documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. Blockchain appears nowhere, and no document covers training machine learning models.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide says GOGC is set with the `GOGC` environment variable or `debug.SetGCPercent`, and that `GOGC=off` turns the collector off. Its examples use values of 100, 50 and 200, but it never states the default.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as the public Google-run module mirror used by default, but give no count of modules it serves.
Sources: doc/modules/managing-dependencies.md:548-553; ref/mod.md:3507-3516; ref/mod.md:4502-4509