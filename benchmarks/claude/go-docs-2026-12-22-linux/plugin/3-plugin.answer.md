## go-01
Answer: No. Go has no ternary operator (`?:`). Use an if-else statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The if-else form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/effective_go.html:extracted-lines:1557; doc/faq.md:1306

## go-03
Answer: Go 1.21 added the `clear` built-in. On a map it deletes all elements; on a slice it sets all elements to zero. The same release also added `reflect.Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:38-50; doc/go1.21.md:932-937

## go-04
Answer: No, not since Go 1.22. Before 1.22 a for loop's variables were created once and updated on each iteration, so closures could share them. The fix then was to pass the value as an argument to the closure or to write `v := v`. In Go 1.22 each iteration creates new variables. Because of this, `vet` no longer reports such captures in files that require Go 1.22 or newer, whether through go.mod or a build constraint.
Sources: doc/go1.22.md:26-32; doc/go1.22.md:133-143; doc/faq.md:1444-1518

## go-05
Answer: This is the Go 1.25 behaviour. On Linux, the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this limit usually corresponds to the "CPU limit" option. The "CPU requests" option is ignored. On all OSes, the runtime also updates `GOMAXPROCS` periodically when the CPU count or the cgroup limit changes. Both behaviours are turned off if `GOMAXPROCS` is set by environment variable or by `runtime.GOMAXPROCS`. They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:94-121

## go-06
Answer: Go 1.17 benchmarks showed about 5% better performance and about 2% smaller binaries. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011`; this arrived in Go 1.13. Yes, digits can be grouped with underscores, as in `0b_1010_0110`. An underscore may go between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. A type alias can now be parameterized like a defined type. For now it can be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting will be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. The environment variable is `GOMEMLIMIT`; you can also use `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`.
Sources: doc/go1.19.md:149-170; doc/gc-guide.html:extracted-lines:139

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on toolchain switching. The `<name>+auto` form, such as `go1.21.3+auto`, sets the starting default toolchain. The `toolchain` directive in go.mod suggests a minimum toolchain, which may be newer than the strict minimum in the `go` line. If the `toolchain` line is missing, it is treated as `toolchain goV`, where V is the version from the `go` line.
Sources: doc/toolchain.md:47-60; doc/toolchain.md:124-145; doc/go1.21.md:155-176

## go-11
Answer: Yes, since Go 1.21: the `-pgo` flag now defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory and uses it if it is there. PGO was a preview in Go 1.20.
Sources: doc/go1.21.md:178-187; doc/go1.21.md:258-268

## go-12
Answer: By default, an `sql.DB` keeps two idle connections at any given moment. You can change this with `DB.SetMaxIdleConns`. If you raise it, you can also use `DB.SetConnMaxIdleTime` to release those connections later when the system is quiet.
Sources: doc/database/manage-connections.md:45-67

## go-13
Answer: No. Parameter placeholders depend on the database system and the driver. For example, the pq driver for Postgres uses the form `$1` instead of `?`.
Sources: doc/database/sql-injection.md:23-25

## go-14
Answer: No. A version with a pre-release suffix, such as `-beta.2`, counts as unstable and is not subject to compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`. Only a stable release guarantees backward compatibility.
Sources: ref/mod.md:130-133; doc/modules/version-numbers.md:35-83

## go-15
Answer: The allowed keywords are `module`, `go`, `require`, `replace`, `exclude` and `retract`. A keyword shared by adjacent lines can be factored out to form a block.
Sources: ref/mod.md:397-401; ref/mod.md:339-353

## go-16
Answer: If the first proxy finds no module, the go command tries the next entry in the `GOPROXY` list, and reports an error when no entries are left. If modules are found but none of them contains the package, it reports an error. If several contain the package, it uses the one with the longest path. With a private proxy in the list, the fallback to the next entry happens only on a 404 or 410 response; any other error status stops the fallback.
Sources: ref/mod.md:303-316; ref/mod.md:3713-3740

## go-17
Answer: 5 MiB. The work is 8 MiB of live heap plus 2 MiB of roots, so 10 MiB, and 50% of that is 5 MiB. The formula is target heap = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set (stacks and globals) counts, but only since Go 1.18. Before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-103

## go-18
Answer: `go mod init` with the module path, for example `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`, for example `go test -fuzz=Fuzz` in the tutorial. The default go command settings should work for most fuzzing.
Sources: doc/security/fuzz/index.md:181-186; doc/tutorial/fuzz.md:304-319

## go-20
Answer: NOT DOCUMENTED. The documents never mention Django or Ruby on Rails. The only deployment-related advice found is the GC guide's warning not to use the memory limit in an execution environment you don't control.
Sources: doc/faq.md; doc/gc-guide.html:extracted-lines:203

## go-21
Answer: NOT DOCUMENTED. No indexed document mentions Terraform, Ansible or provisioning.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents don't cover machine learning models or blockchain nodes; the term "blockchain" doesn't appear in any document.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide uses GOGC=100 in its examples but never calls it the default. It says GOGC can be set with the `GOGC` environment variable or `debug.SetGCPercent`, and turned off with `GOGC=off`.
Sources: doc/gc-guide.html:extracted-lines:99-119

## go-24
Answer: NOT DOCUMENTED. No number is given. The documents only say that Go tools download modules by default from proxy.golang.org (a public mirror run by Google) or directly from the module's repository.
Sources: doc/modules/managing-dependencies.md:550-568; ref/mod.md:3713-3740