I've finished reading the docs and checked the search results for the undocumented topics, so here are the answers.

## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because it was too often used to create impenetrably complex expressions.
Sources: doc/faq.md:1522-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values around on channels so that only one goroutine has access to a value at any given time. The docs add that this can be taken too far: simple cases such as reference counts may be best done with a mutex, and the `sync` and `sync/atomic` packages suit such small tasks.
Sources: doc/effective_go.html:2709-2733, doc/faq.md:1290-1312

## go-03
Answer: Go 1.21 added `clear`. It deletes all elements from a map; for a slice, it zeroes all elements.
Sources: doc/go1.21.md:38-50

## go-04
Answer: No, not since Go 1.22: each iteration creates new variables, so closures no longer share one. Before Go 1.22, a loop's variables were created once and updated by each iteration, so closures did share them. The workaround was to pass the variable as an argument or write `v := v` inside the loop. In describing `vet`, the docs tie the new semantics to files that require Go 1.22 or newer, through go.mod or a build constraint.
Sources: doc/go1.22.md:28-32, doc/go1.22.md:131-143, doc/faq.md:1444-1518

## go-05
Answer: Since Go 1.25, on Linux, the runtime considers the CPU bandwidth limit of the cgroup containing the process. If that limit is lower than the number of logical CPUs available, `GOMAXPROCS` defaults to the lower limit; otherwise it defaults to the number of logical CPUs. In Kubernetes the cgroup limit generally corresponds to the "CPU limit" option, and the "CPU requests" option is ignored.
- **Updates:** On all OSes, the runtime periodically updates the value if the CPU count or cgroup limit changes.
- **Disabling:** Both behaviours are off if `GOMAXPROCS` is set manually (environment variable or `runtime.GOMAXPROCS` call). They can also be disabled with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`, respectively.

Sources: doc/go1.25.md:96-121

## go-06
Answer: About 5% faster in Go 1.17, on representative benchmarks, with binaries typically about 2% smaller. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).

Later releases extended it:
- **Go 1.18:** `amd64` on all operating systems, plus `arm64`, `ppc64` and `ppc64le`. Typical improvements were 10% or more on 64-bit ARM and PowerPC.
- **Go 1.19:** `riscv64`, typically 10% or more.
- **Go 1.22:** `loong64`.
- **Go 1.26:** `s390x`.

Sources: doc/go1.17.md:371-392, doc/go1.18.md:472-483, doc/go1.19.md:62-67, doc/go1.22.md:881-884, doc/go1.26.md:746-750

## go-07
Answer: `0b` or `0B`, for example `0b1011`. Yes, digits of any number literal can be grouped with underscores, for example `0b_1010_0110`. An underscore may appear between any two digits or between the prefix and the first digit. Both features came in Go 1.13, so if go.mod specifies a language version it must be at least `1.13`.
Sources: doc/go1.13.md:34-57, doc/go1.13.md:70-73

## go-08
Answer: Go 1.24. Go 1.23 had only preview support, behind `GOEXPERIMENT=aliastypeparams`. In Go 1.24 the feature could still be disabled with `GOEXPERIMENT=noaliastypeparams`. Starting with Go 1.28, declaring a generic type alias strictly requires language version Go 1.24 or later (for example `go 1.24` in go.mod).
Sources: doc/go1.24.md:20-25, doc/go1.23.md:39-41, doc/go1.28.md:112-119

## go-09
Answer: Go 1.19 introduced it, and the `GOMEMLIMIT` environment variable sets it. The equivalent API is `runtime/debug.SetMemoryLimit`. The limit is respected even with `GOGC=off`.
Sources: doc/go1.19.md:151-171, doc/gc-guide.html:641-647

## go-10
Answer: The default is `GOTOOLCHAIN=auto` (shorthand for `local+auto`), set in `$GOROOT/go.env` in standard toolchains. Repackaged toolchains may change it, and if that file is missing or sets no default, `local` is assumed. The `toolchain` directive suggests a minimum toolchain. It takes effect only when the module is the main module and the default toolchain is older than the suggested one. The `go` directive, by contrast, sets the mandatory minimum Go version.
Sources: doc/toolchain.md:134-143, doc/toolchain.md:208-222, doc/go1.21.md:171-176, ref/mod.md:627-634

## go-11
Answer: Yes, since Go 1.21: `-pgo` defaults to `-pgo=auto`, which enables PGO if a profile is found. The `go` command looks for a file named `default.pgo` in the main package's directory. Use `-pgo=<path>` for another profile or `-pgo=off` to disable it. Before Go 1.21 the default was `-pgo=off`.
Sources: doc/pgo.md:55-71, doc/go1.21.md:181-186

## go-12
Answer: Two. Change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Parameter placeholders vary depending on the DBMS and driver. For example, the `pq` driver for Postgres requires a form like `$1` instead of `?`.
Sources: doc/database/querying.md:59-62, doc/database/sql-injection.md:23-25, doc/database/prepared-statements.md:9-12

## go-14
Answer: No. A pre-release version such as an alpha or beta (`vx.x.x-beta.2`) carries no stability guarantees. It is considered unstable and is not subject to compatibility requirements; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:74-78, doc/modules/version-numbers.md:145-158, ref/mod.md:130-133, ref/mod.md:4773-4776

## go-15
Answer: `module`, `go`, `toolchain`, `godebug`, `require`, `tool`, `ignore`, `exclude`, `replace` and `retract`. Each has its own documented section. The reference is internally inconsistent: its "Lexical elements" text lists only `module`, `go`, `require`, `replace`, `exclude` and `retract`, and its summary grammar omits `toolchain` and `godebug`. There must be exactly one `module` directive and at most one `go` directive.
Sources: ref/mod.md:397-398, ref/mod.md:476-484, ref/mod.md:497-500, ref/mod.md:611-612, ref/mod.md:627-950, doc/modules/gomod-ref.md:68-718

## go-16
Answer: It tries the next entry in the `GOPROXY` list; if no entries are left, it reports an error. With the default `https://proxy.golang.org,direct`, that means connecting directly to the version control system.
- **Comma after the proxy URL:** it falls back only after a 404 or 410; any other error is terminal.
- **Pipe (`|`) after the proxy URL:** it falls back after any error.
- **Exception:** if modules are found but none contains the package, an error is reported instead.

Sources: ref/mod.md:294-328, ref/mod.md:3873-3887, ref/mod.md:4466-4482, doc/go1.15.md:103-111

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 + 1 + 1). Yes, the root set (goroutine stacks and global pointers) counts, but only as of Go 1.18; previously only the live heap counted. The formula is new heap memory = (live heap + GC roots) × GOGC / 100.
Sources: doc/gc-guide.html:433-455, doc/gc-guide.html:1990

## go-18
Answer: `go mod init example/hello` (in general, `go mod init` followed by your module path).
Sources: doc/tutorial/getting-started.html:103-126

## go-19
Answer: Run `go test -fuzz=FuzzTestName`. The flag takes a regex that must match a single fuzz test. Other tests in the package run first by default. Fuzzing continues until a failing input is found or you cancel it (Ctrl-C), unless you limit it with `-fuzztime`, for example `-fuzztime 30s`. Plain `go test`, without `-fuzz`, runs the fuzz test as a unit test on the seed corpus only.
Sources: doc/security/fuzz/index.md:72-100, doc/security/fuzz/index.md:179-199, doc/tutorial/fuzz.md:695-699

## go-20
Answer: NOT DOCUMENTED
The documents never mention Django or Ruby on Rails; the nearest material is a tutorial on building a RESTful web service with Go and the Gin framework, which does not cover them.
Sources: doc/tutorial/web-service-gin.md:7, doc/tutorial/web-service-gin.md:583-584 (plus a text search of the whole folder)

## go-21
Answer: NOT DOCUMENTED
The documents never mention Terraform or Ansible; the FAQ only notes that cloud infrastructure projects such as Docker and Kubernetes are written in Go.
Sources: doc/faq.md:202-206 (plus a text search of the whole folder)

## go-22
Answer: NOT DOCUMENTED
The documents contain nothing on training machine learning models or running blockchain nodes.
Sources: none

## go-23
Answer: NOT DOCUMENTED
The documents explain what GOGC does, how to set it (the `GOGC` environment variable or `SetGCPercent`) and how to turn it off (`GOGC=off`), and use 100 as an example value, but never state the default.
Sources: doc/gc-guide.html:416-493, doc/gc-guide.html:708, doc/go1.18.md:448-455, doc/go1.19.md:151-164, doc/go1.9.md:291-296

## go-24
Answer: NOT DOCUMENTED
The documents describe `proxy.golang.org` as a public module proxy operated by Google and the default first entry in `GOPROXY`, but give no count of the modules it serves.
Sources: ref/mod.md:3873-3887, ref/mod.md:4500-4507, doc/modules/managing-dependencies.md:551-567