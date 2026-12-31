## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. It was left out because the designers had seen it used too often to create impenetrably complex expressions.
Sources: doc/faq.md:1522-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values over channels so that only one goroutine has access to a value at any given time. This can be taken too far: simple cases such as reference counts may be best done with a mutex around an integer, and the `sync` and `sync/atomic` packages suit such simple tasks.
Sources: doc/effective_go.html:2709-2733, doc/faq.md:1290-1312

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map; on a slice it zeroes all elements.
Sources: doc/go1.21.md:38-50

## go-04
Answer: No, not since Go 1.22: each iteration creates new variables, so closures no longer share one. Before Go 1.22 the variable was created once and shared by all iterations. For that older behavior, pass the variable as an argument to the closure or redeclare it with `v := v`. The `vet` tool applies the new semantics to files that require Go 1.22 or newer, through `go.mod` or a per-file build constraint.
Sources: doc/go1.22.md:28-32, doc/go1.22.md:131-143, doc/faq.md:1444-1518, doc/effective_go.html:2888-2892

## go-05
Answer: Since Go 1.25, on Linux, the runtime considers the CPU bandwidth limit of the cgroup containing the process. If that limit is lower than the number of logical CPUs available, `GOMAXPROCS` defaults to the lower limit; otherwise the default is the logical CPU count. In Kubernetes this limit generally corresponds to the "CPU limit" option; the "CPU requests" option is ignored.
- On all OSes, the runtime also updates the value periodically if the CPU count or cgroup limit changes.
- Both behaviors are disabled if `GOMAXPROCS` is set manually, by environment variable or `runtime.GOMAXPROCS` call. They can also be disabled with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`, respectively.

Sources: doc/go1.25.md:96-118

## go-06
Answer: About 5% in Go 1.17, on a representative set of benchmarks, with binaries typically about 2% smaller. It was enabled there for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).

Later releases extended it:
- Go 1.18: `amd64` on all operating systems, plus `arm64`, `ppc64` and `ppc64le`, with typical improvements of 10% or more on 64-bit ARM and PowerPC.
- Go 1.19: `riscv64`, typically 10% or more.
- Go 1.22: `loong64` (no figure given).
- Go 1.26: `s390x` (no figure given).

Sources: doc/go1.17.md:373-392, doc/go1.18.md:474-488, doc/go1.19.md:62-67, doc/go1.22.md:881-884, doc/go1.26.md:746-750

## go-07
Answer: The prefix is `0b` or `0B`, for example `0b1011`. Yes, digits of any number literal can be grouped with underscores, for example `0b_1010_0110`. An underscore may appear between any two digits or between the literal prefix and the first digit. Both features arrived in Go 1.13; if you use modules, `go.mod` must specify a language version of at least `1.13`.
Sources: doc/go1.13.md:34-57, doc/go1.13.md:70-73

## go-08
Answer: Since Go 1.24 (Go 1.23 had only preview support). In 1.24 the feature could be disabled with `GOEXPERIMENT=noaliastypeparams`, a setting slated for removal in Go 1.25. Starting with Go 1.28, declaring a generic type alias requires language version Go 1.24 or later. Earlier compilers mistakenly checked only for Go 1.23.
Sources: doc/go1.24.md:20-25, doc/go1.23.md:39, doc/go1.28.md:112-119

## go-09
Answer: Go 1.19 introduced it, and the `GOMEMLIMIT` environment variable sets it (equivalent to `runtime/debug.SetMemoryLimit`). The limit covers the Go heap and all other memory managed by the runtime, and is respected even with `GOGC=off`. Small limits, on the order of tens of megabytes or less, are less likely to be respected.
Sources: doc/go1.19.md:149-171

## go-10
Answer: The default is `GOTOOLCHAIN=auto` (shorthand for `local+auto`), which switches to a newer toolchain as needed. Standard toolchains set it in `$GOROOT/go.env`. Repackaged toolchains may change it, and if that file is missing or sets no default, `local` is assumed.

The `toolchain` directive suggests a minimum toolchain. It only has an effect in the main module (or workspace), and when the default toolchain is older than the suggested one. The `go` directive, by contrast, sets the strict required minimum.
Sources: doc/toolchain.md:52-56, doc/toolchain.md:127-143, doc/toolchain.md:208-222, doc/go1.21.md:167-176, ref/mod.md:627-634

## go-11
Answer: Yes, since Go 1.21: `-pgo` defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory and enables PGO if it is present. Use `-pgo=off` to disable it, or `-pgo=<path>` to use a specific profile. Before Go 1.21 the default was `-pgo=off`.
Sources: doc/pgo.md:53-71, doc/go1.21.md:180-186

## go-12
Answer: Two idle connections. Change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Parameter placeholders vary depending on the DBMS and driver. For example, the pq driver for Postgres requires a placeholder like `$1` instead of `?`.
Sources: doc/database/querying.md:59-62, doc/database/prepared-statements.md:9-12, doc/database/change-data.md:42-45, doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as an alpha or beta carries no stability guarantees and is not subject to compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:74-78, doc/modules/version-numbers.md:145-158, doc/modules/release-workflow.md:99-101, ref/mod.md:130-133

## go-15
Answer: The documented directives are `module`, `go`, `toolchain`, `godebug`, `require`, `tool` (since Go 1.24), `ignore`, `exclude`, `replace` and `retract`.

The reference is inconsistent here. Its lexical section lists only `module`, `go`, `require`, `replace`, `exclude` and `retract` as allowed keywords. The same document and the go.mod reference define the other four in their own sections.
Sources: ref/mod.md:397-398, ref/mod.md:475-485, ref/mod.md:497-782, ref/mod.md:784-950, doc/modules/gomod-ref.md:68-718

## go-16
Answer: It tries the next entry in the `GOPROXY` list; if no entries are left, it reports an error.
- With the default `https://proxy.golang.org,direct`, it falls back to connecting directly to the version control system.
- After a comma, fallback happens only on a 404 or 410 response; other errors are terminal. After a pipe (`|`), it falls back after any error.
- If modules are found but none contains the requested package, an error is reported.

Sources: ref/mod.md:303-328, ref/mod.md:3873-3887, ref/mod.md:4467-4506

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 + 1 + 1). Yes, the root set (goroutine stacks and global pointers) counts, but only as of Go 1.18; previously only the live heap counted. The formula is: new heap memory = (live heap + GC roots) × GOGC / 100.
Sources: doc/gc-guide.html:433-455, doc/gc-guide.html:1990

## go-18
Answer: `go mod init`, given the module path. In the tutorial it is `go mod init example/hello`.
Sources: doc/tutorial/getting-started.html:103-126

## go-19
Answer: Run `go test -fuzz=FuzzTestName`, where the value is a regex matching a single fuzz test.
- By default it runs until a failing input is found or you cancel it (Ctrl^C). Limit it with `-fuzztime`, for example `go test -fuzz=Fuzz -fuzztime 30s`.
- Other tests in the package run first by default.
- Without `-fuzz`, plain `go test` runs the fuzz test like a unit test, on the seed corpus only.
- Use a platform with coverage instrumentation (currently AMD64 and ARM64).

Sources: doc/security/fuzz/index.md:72-100, doc/security/fuzz/index.md:179-199, doc/tutorial/fuzz.md:301-317, doc/tutorial/fuzz.md:695-699

## go-20
Answer: NOT DOCUMENTED
The documents never mention Django or Ruby on Rails; the nearest material is a Go-only tutorial on building a web service with Gin.
Sources: doc/tutorial/web-service-gin.md (search matches only); searched the whole documentation folder for the terms

## go-21
Answer: NOT DOCUMENTED
The documents never mention Terraform or Ansible; they only note that cloud infrastructure projects such as Docker and Kubernetes are written in Go.
Sources: doc/faq.md:200-206; searched the whole documentation folder for the terms

## go-22
Answer: NOT DOCUMENTED
The documents contain nothing on machine learning or blockchain nodes.
Sources: none (searched the whole documentation folder for the terms)

## go-23
Answer: NOT DOCUMENTED
The GC guide explains what GOGC does, uses 100 as an example value, and says it is set through the `GOGC` environment variable or `SetGCPercent` (`GOGC=off` disables the GC if no memory limit applies), but it never states the default.
Sources: doc/gc-guide.html:416-493, doc/gc-guide.html:1956-2067, doc/go1.19.md:149-171, doc/go1.9.md:291-296

## go-24
Answer: NOT DOCUMENTED
The documents describe `proxy.golang.org` as a public module proxy run by Google and the first entry in the default `GOPROXY`, but give no count of modules served.
Sources: ref/mod.md:3873-3887, ref/mod.md:4500-4507, doc/modules/managing-dependencies.md:551, doc/go1.13.md:24