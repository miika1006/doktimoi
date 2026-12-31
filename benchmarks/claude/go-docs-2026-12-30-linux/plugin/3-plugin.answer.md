## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left it out because it was too often used to create impenetrably complex expressions.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." Pass shared values over channels so that only one goroutine has access to the value at a time. This can be taken too far: a reference count, for instance, may be best done with a mutex around an integer.
Sources: doc/faq.md:1297-1306; doc/effective_go.html:extracted-lines:1549-1559

## go-03
Answer: Go 1.21 added `clear`. It deletes all elements from a map; for a slice, it zeroes all the elements.
Sources: doc/go1.21.md:36-50

## go-04
Answer: No, not since Go 1.22: each iteration creates new variables. Before 1.22, all closures shared a single variable, and the workaround was to pass it as an argument or write `v := v`. The `vet` notes tie the new semantics to files that require Go 1.22 or newer, through the go.mod file or a per-file build constraint.
Sources: doc/go1.22.md:30-34; doc/go1.22.md:133-143; doc/faq.md:1444-1518

## go-05
Answer: Since Go 1.25, on Linux, the runtime considers the CPU bandwidth limit of the process's cgroup (generally the Kubernetes "CPU limit"). If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the limit; otherwise it defaults to the number of logical CPUs. The Kubernetes "CPU requests" option is ignored.
- On all OSes, the runtime periodically updates the value if the CPU count or cgroup limit changes.
- Both behaviors are disabled if `GOMAXPROCS` is set manually (environment variable or `runtime.GOMAXPROCS` call), or with GODEBUG `containermaxprocs=0` and `updatemaxprocs=0` respectively.

Sources: doc/go1.25.md:94-121

## go-06
Answer:
- **Go 1.17:** about 5% faster in representative benchmarks, with binaries typically about 2% smaller. Enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
- **Go 1.18:** extended to `arm64`, `ppc64` and `ppc64le`, and to `amd64` on all operating systems. Typical improvements were 10% or more on 64-bit ARM and PowerPC.
- **Go 1.19:** added `riscv64`, with typical improvements of 10% or more.

Sources: doc/go1.17.md:371-381; doc/go1.18.md:474-483; doc/go1.19.md:62-67

## go-07
Answer: The prefix is `0b` or `0B`, e.g. `0b1011` (since Go 1.13). Yes, digits can be grouped with underscores, e.g. `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the literal prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24 (Go 1.23 had only preview support, behind `GOEXPERIMENT=aliastypeparams`). In 1.24 the feature could be disabled with `GOEXPERIMENT=noaliastypeparams`, a setting to be removed in Go 1.25. Starting with Go 1.28, declaring a generic type alias requires language version Go 1.24 or later.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:38-41; doc/go1.28.md:110-119

## go-09
Answer: Go 1.19, set with the `GOMEMLIMIT` environment variable (or equivalently `runtime/debug.SetMemoryLimit`). The limit is respected even if `GOGC=off`, but it is soft, so the runtime does not guarantee staying under it.
Sources: doc/go1.19.md:147-170; doc/gc-guide.html:extracted-lines:139; doc/gc-guide.html:extracted-lines:177

## go-10
Answer: The default is `GOTOOLCHAIN=auto` (shorthand for `local+auto`), set by `$GOROOT/go.env` in standard toolchains. Repackaged toolchains may change it, and if that file is missing or sets no default, `local` is assumed. The `toolchain` directive suggests a minimum toolchain. It takes effect only when the module is the main module and the default toolchain is older than the suggested one. The `go` directive, by contrast, sets the strict required minimum.
Sources: doc/toolchain.md:53; doc/toolchain.md:205-222; doc/go1.21.md:174-176; ref/mod.md:627-634

## go-11
Answer: Yes, since Go 1.21, where `-pgo` defaults to `-pgo=auto`, but it applies only if a profile is present. The go command looks for a file named `default.pgo` in the main package's directory. Use `-pgo=off` to disable PGO, or `-pgo=<path>` to use another profile.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268; doc/pgo.md:53-65

## go-12
Answer: Two idle connections at any given moment. Change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Parameter placeholders vary depending on the DBMS and driver. For example, the `pq` driver for Postgres requires `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version (alpha or beta, e.g. `vx.x.x-beta.2`) carries no stability guarantees, and unstable versions are not subject to compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:74-79; doc/modules/version-numbers.md:146-149; ref/mod.md:130-133

## go-15
Answer: The documented directives are `module`, `go`, `toolchain`, `godebug`, `require`, `tool`, `ignore`, `exclude`, `replace` and `retract`. The reference is inconsistent here:
- Its "allowed keywords" sentence lists only `module`, `go`, `require`, `replace`, `exclude` and `retract`.
- Its grammar adds `tool` and `ignore`.
- `toolchain` and `godebug` have their own directive sections but are missing from both lists.

Sources: ref/mod.md:397-398; ref/mod.md:469-485; ref/mod.md:627-650; ref/mod.md:652-677; ref/mod.md:725-758

## go-16
Answer: It tries the next entry in the `GOPROXY` list, and reports an error if no entries are left.
- After a comma, it falls back only on a 404 or 410 response; other errors are terminal.
- After a pipe (`|`), it falls back after any error, including timeouts.
- With the default `https://proxy.golang.org,direct`, it falls back to a direct connection to the repository.
- If a proxy has matching modules but none contains the package, an error is reported instead of falling back.

Sources: ref/mod.md:303-328; ref/mod.md:4467-4506

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 + 1 + 1). Yes, the root set (goroutine stacks and global pointers) counts, but only as of Go 1.18; previously only the live heap was counted.
Sources: doc/gc-guide.html:extracted-lines:93-103

## go-18
Answer: `go mod init` followed by the module path; in the tutorial, `go mod init example/hello`.
Sources: doc/tutorial/getting-started.html:extracted-lines:48-60

## go-19
Answer: Run `go test -fuzz=Fuzz`. It runs until it finds a failing input or you press `ctrl-C`; limit the time with `-fuzztime`, e.g. `go test -fuzz=Fuzz -fuzztime 30s`. Plain `go test` (or `go test -run=FuzzReverse`) runs only the seed inputs, without fuzzing.
Sources: doc/tutorial/fuzz.md:291-317; doc/tutorial/fuzz.md:668-700

## go-20
Answer: NOT DOCUMENTED
The documents never mention Django or Ruby on Rails; the nearest material is a tutorial on building a RESTful API with Go and Gin, and a note on memory limits for web services in containers.
Sources: doc/tutorial/web-service-gin.md:6-35; doc/gc-guide.html:extracted-lines:189-193

## go-21
Answer: NOT DOCUMENTED
The documents never mention Terraform or Ansible; the FAQ says only that cloud infrastructure projects such as Docker and Kubernetes are written in Go.
Sources: doc/faq.md:200-215

## go-22
Answer: NOT DOCUMENTED
Searches found nothing on training machine learning models, and the word "blockchain" does not appear; the FAQ only mentions Go's use at Google in areas such as site reliability engineering and large-scale data processing.
Sources: doc/faq.md:185-198

## go-23
Answer: NOT DOCUMENTED
The documents explain what GOGC does, how to set it (`GOGC` or `SetGCPercent`) and how to turn it off (`GOGC=off`), and use 100 as an example value, but no passage I found states the default.
Sources: doc/gc-guide.html:extracted-lines:93-157; doc/gc-guide.html:extracted-lines:527-565; doc/go1.19.md:147-170; doc/go1.9.md:281-305

## go-24
Answer: NOT DOCUMENTED
The documents describe `proxy.golang.org` as a public module mirror run by Google and the first entry in the default `GOPROXY`, but I found no figure for how many modules it serves.
Sources: doc/modules/managing-dependencies.md:548-575; ref/mod.md:3866-3885; ref/mod.md:4500-4506