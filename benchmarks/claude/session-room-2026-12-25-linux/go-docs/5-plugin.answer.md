## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left `?:` out because it was used too often to build impenetrably complex expressions. The if-else form is longer but clearer, and a language needs only one conditional control flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." For example, structure the program so that only one goroutine at a time is responsible for a given piece of data, and use channels to control access. Effective Go adds that this can be taken too far: a reference count may be best done with a mutex around an integer variable.
Sources: doc/faq.md:1297-1306; doc/effective_go.html:extracted-lines:1557-1559

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map; on a slice it zeroes all elements rather than removing them. Go 1.21 also added the matching `reflect` method `Value.Clear`.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-937

## go-04
Answer: Not from Go 1.22 onward. Before 1.22, every iteration used the same instance of the loop variable, so closures shared it (for example printing `c, c, c`); the workaround was to pass the value as an argument to the closure. In Go 1.22, loop variables are created anew for each iteration. This applies to files that require Go 1.22 or newer through go.mod or a build constraint. `vet` no longer reports these captures in such files. Go 1.21 had only a preview (LoopvarExperiment).
Sources: doc/faq.md:1446-1498; doc/go1.22.md:133-143; doc/go1.21.md:115-119

## go-05
Answer: This is the behaviour from Go 1.25:
- **Cgroup limit:** on Linux, the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this generally corresponds to the "CPU limit" option.
- **Ignored setting:** the "CPU requests" option is not considered.
- **Updates:** on all OSes, the runtime periodically updates `GOMAXPROCS` if the CPU count or the cgroup limit changes.
- **Disabling:** both behaviours are off if `GOMAXPROCS` is set manually (environment variable or `runtime.GOMAXPROCS`). They can also be disabled with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:104-121

## go-06
Answer: Go 1.17's register-based calling convention improved performance by about 5% on benchmarks, and binaries were typically about 2% smaller. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: Use the prefix `0b` or `0B` (e.g. `0b1011`), available since Go 1.13. Yes, digits can be grouped with underscores, e.g. `1_000_000` or `0b_1010_0110`. An underscore may appear between any two digits, or between the literal prefix and the first digit.
Sources: doc/go1.13.md:34-63

## go-08
Answer: Go 1.24 fully supports generic type aliases. In 1.24 the feature can still be disabled with `GOEXPERIMENT=noaliastypeparams`, but that setting was to be removed in Go 1.25. Go 1.23 had only a preview, enabled with `GOEXPERIMENT=aliastypeparams`, and it did not work across package boundaries.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:38-41

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages, and it applies even with `GOGC=off`.
Sources: doc/go1.19.md:147-166; doc/gc-guide.html:extracted-lines:139-143

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which enables toolchain switching. Standard toolchains set this in `$GOROOT/go.env`; if that file is missing or sets nothing, the go command assumes `local`. The `toolchain` directive in go.mod declares a suggested toolchain. It only takes effect when the module is the main module and the default toolchain is older than the suggested one. The suggested version cannot be lower than the `go` directive's version.
Sources: doc/toolchain.md:47-60; doc/toolchain.md:205-214; ref/mod.md:627-637; doc/modules/gomod-ref.md:219-227

## go-11
Answer: Yes, since Go 1.21: the `-pgo` build flag defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory and uses it if present. In Go 1.20 PGO was a preview that had to be requested with the `-pgo` flag.
Sources: doc/go1.21.md:178-187; doc/go1.21.md:260-268; doc/go1.20.md:151-161

## go-12
Answer: Two. By default an `sql.DB` keeps two idle connections at any given moment. You can change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Parameter placeholders vary by DBMS and driver. For example, the pq driver for Postgres requires `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks a milestone like alpha or beta and carries no stability guarantees. Pre-release versions count as unstable, so they are not subject to compatibility requirements; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:73-78; ref/mod.md:130-133

## go-15
Answer: The allowed keywords are `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same lexical section lists only these, but the go.mod reference also documents a `toolchain` directive (see go-10).
Sources: ref/mod.md:397-401; ref/mod.md:627-637

## go-16
Answer: It tries the next entry in the `GOPROXY` list, and if no entries are left it reports an error. The separator decides when it falls back:
- **Comma after a URL:** it falls back only after a 404 or 410 response; any other error is terminal.
- **Pipe after a URL:** it falls back after any error, including timeouts.

With the default `https://proxy.golang.org,direct`, it falls back to a direct connection when the mirror does not have the module.
Sources: ref/mod.md:310-316; ref/mod.md:4467-4506

## go-17
Answer: 5 MiB. The amount is (8 + 1 + 1 MiB) × 50/100, from the formula target = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set (stacks and globals) counts, but only as of Go 1.18; before that, only the live heap was counted.
Sources: doc/gc-guide.html:extracted-lines:99-103

## go-18
Answer: `go mod init`, given the module path, e.g. `go mod init example/hello`. It prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test -fuzz={FuzzTestName}` (the tutorial uses `-fuzz=Fuzz`). By default fuzzing runs until it finds a failing input or you cancel it (e.g. Ctrl^C). `go test` also has the `-fuzztime` and `-fuzzminimizetime` options.
Sources: doc/security/fuzz/index.md:95-100; doc/security/fuzz/index.md:181-186; doc/tutorial/fuzz.md:304-306; doc/go1.18.md:366-381

## go-20
Answer: NOT DOCUMENTED. The documents never mention Django or Ruby on Rails; the only related text is general guidance on server project layout and deployment.
Sources: doc/modules/layout.md:253-259

## go-21
Answer: NOT DOCUMENTED. Terraform, Ansible and infrastructure provisioning do not appear in the documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents contain nothing about training machine learning models or running blockchain nodes in Go.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide says GOGC can be set with the `GOGC` environment variable or `debug.SetGCPercent`, and turned off with `GOGC=off`. Its examples use GOGC=100, but it never states that 100 is the default.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents say proxy.golang.org is the public Google-run module mirror and the default proxy, but give no count of the modules it serves.
Sources: doc/modules/managing-dependencies.md:548-553; ref/mod.md:3491-3522; ref/mod.md:3866-3877