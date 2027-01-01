## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says `?:` was left out because it was used too often to build hard-to-read expressions, and that the `if-else` form, though longer, is clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Shared values are passed around on channels, so only one goroutine has access to a value at any given time, and data races cannot occur by design.
Sources: doc/effective_go.html:extracted-lines:1555-1557; doc/faq.md:1306

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. The same release added `reflect.Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:38-50; doc/go1.21.md:932-937

## go-04
Answer: Not since Go 1.22. Before 1.22, every loop iteration used the same variable, so closures shared it (for example printing `c, c, c`). The workarounds were to pass the variable to the closure as an argument or to write `v := v`. Go 1.22 creates a new variable for each iteration, which removes the problem.
Sources: doc/faq.md:1446-1479; doc/faq.md:1480-1518

## go-05
Answer: This is the Go 1.25 behaviour:
- **Linux:** the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower value.
- **All OSes:** the runtime periodically updates `GOMAXPROCS` if the CPU count or the cgroup limit changes.
- **Kubernetes:** the cgroup limit generally corresponds to the "CPU limit" option. The "CPU requests" option is not considered.
- **Turning it off:** both behaviours are disabled if `GOMAXPROCS` is set manually (environment variable or `runtime.GOMAXPROCS`). They can also be disabled with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:104-121

## go-06
Answer: In Go 1.17, benchmarks showed about 5% better performance and about 2% smaller binaries. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-383

## go-07
Answer: The prefix is `0b` or `0B` (e.g. `0b1011`). Yes, since Go 1.13 digits can be grouped with underscores (e.g. `0b_1010_0110`, `1_000_000`). An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24, where a type alias can be parameterized like a defined type. Go 1.23 only had preview support behind `GOEXPERIMENT=aliastypeparams`. In 1.24 the feature could still be disabled with `GOEXPERIMENT=noaliastypeparams`, a setting to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:38-41

## go-09
Answer: Go 1.19 introduced it. It is set with the `GOMEMLIMIT` environment variable, or with `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`.
Sources: doc/go1.19.md:150-166; doc/gc-guide.html:extracted-lines:139

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which enables automatic toolchain switching. In standard toolchains this default comes from `$GOROOT/go.env`; if that file is missing or sets no default, the go command assumes `local`. The `toolchain` directive in go.mod declares a suggested toolchain. It only takes effect when the module is the main module and the default toolchain is older, and it cannot be lower than the `go` version. The `go` line sets the minimum required Go version.
Sources: doc/toolchain.md:20-60; doc/toolchain.md:205-214; ref/mod.md:627-634

## go-11
Answer: Yes, since Go 1.21, where `-pgo` defaults to `-pgo=auto`. The go command uses a file named `default.pgo` in the main package's directory if one is present. Before 1.21 the default was `-pgo=off`. You can pass a different profile path with `-pgo=/path`, or disable PGO with `-pgo=off`.
Sources: doc/go1.21.md:180-187; doc/pgo.md:55-71

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the DBMS and driver. For example, the pq driver for Postgres requires `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` is a pre-release milestone (alpha or beta) and carries no stability guarantees. Unstable versions are not subject to compatibility requirements; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:70-83; ref/mod.md:130-133

## go-15
Answer: The "Lexical elements" section lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference also documents `toolchain`, `godebug`, `tool` (since Go 1.24) and `ignore` directives.
Sources: ref/mod.md:397-401; ref/mod.md:627-634; ref/mod.md:652-659; ref/mod.md:725-729; ref/mod.md:754-758

## go-16
Answer: If no modules are found at a `GOPROXY` entry, the go command tries the next entry in the list, and reports an error if no entries are left. If a module is found but doesn't contain the package, it reports an error instead. How errors fall through depends on the separator: after a comma it falls back only on a 404 or 410 response, and after a pipe it falls back on any error.
Sources: ref/mod.md:303-316; ref/mod.md:4476-4481

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 + 1 + 1). Yes, the root set counts: the formula is Live heap + (Live heap + GC roots) × GOGC/100, and GOGC has included the root set since Go 1.18. Before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:99-103

## go-18
Answer: `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:50-60

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`, for example `-fuzz=Fuzz` in the tutorial. By default it keeps running until a failing input is found or you cancel it (Ctrl^C). `go test` also has `-fuzztime` and `-fuzzminimizetime` options.
Sources: doc/security/fuzz/index.md:95-102; doc/security/fuzz/index.md:179-186; doc/tutorial/fuzz.md:304-306; doc/go1.18.md:366-381

## go-20
Answer: NOT DOCUMENTED. The documents never mention Django, Ruby or Rails; the closest material is general server-project layout guidance.
Sources: doc/modules/layout.md:253-259; doc/faq.md:1370-1404

## go-21
Answer: NOT DOCUMENTED. Terraform, Ansible and provisioning never appear; the FAQ only notes that cloud projects like Docker and Kubernetes are written in Go.
Sources: doc/faq.md:202-219

## go-22
Answer: NOT DOCUMENTED. The documents never mention blockchain, and nothing relevant covers training machine learning models.
Sources: doc/security/threat-model.md:1-5

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC, its formula and how to set it (the `GOGC` environment variable, `SetGCPercent`, or `off`), and its examples use GOGC=100, but it never states a default value.
Sources: doc/gc-guide.html:extracted-lines:93-119; doc/gc-guide.html:extracted-lines:157

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as the default public, Google-run module mirror but give no count of the modules it serves.
Sources: doc/modules/managing-dependencies.md:548-572; ref/mod.md:3866-3877