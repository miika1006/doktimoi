I've finished searching the docs and am writing up the answers now.

## go-01
Answer: No. Go has no ternary (`?:`) operation. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because it was too often used to create impenetrably complex expressions.
Sources: doc/faq.md:1522-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values around on channels so that only one goroutine has access to a value at any given time. This can be taken too far: a mutex around an integer may be best for reference counts, and the `sync` and `sync/atomic` packages suit simple tasks like that.
Sources: doc/effective_go.html:2715-2733, doc/faq.md:1290-1312

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map. On a slice, it zeroes all elements.
Sources: doc/go1.21.md:38-50

## go-04
Answer: No, not since Go 1.22: each iteration creates new variables, so closures no longer share one. Before Go 1.22, the loop variable was created once and shared by all closures. The workaround there is to pass it as an argument to the closure or write `v := v` inside the loop. `go vet` ties the new semantics to files that require Go 1.22 or newer, through `go.mod` or a per-file build constraint.
Sources: doc/go1.22.md:28-32, doc/go1.22.md:131-143, doc/faq.md:1446-1518, doc/effective_go.html:2888-2892

## go-05
Answer: Since Go 1.25, on Linux, the runtime considers the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit; otherwise it defaults to the number of logical CPUs. In Kubernetes this generally corresponds to the "CPU limit" option, and the "CPU requests" option is ignored.
- On all OSes, the runtime also updates the value periodically if the CPU count or cgroup limit changes.
- Both behaviors are disabled if `GOMAXPROCS` is set manually, through the environment variable or a `runtime.GOMAXPROCS` call. They can also be disabled with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`, respectively.
- Before 1.25, the default was the number of logical CPUs at startup.

Sources: doc/go1.25.md:96-121

## go-06
Answer: About 5% faster in Go 1.17, on benchmarks of a representative set of packages and programs, with binaries typically about 2% smaller. In 1.17 it was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`). Go 1.18 extended it to `arm64`, `ppc64`/`ppc64le`, and `amd64` on all operating systems, with typical improvements of 10% or more on 64-bit ARM and PowerPC. Later releases added `loong64` (1.22) and `s390x` (1.26).
Sources: doc/go1.17.md:373-381, doc/go1.18.md:474-488, doc/go1.22.md:884, doc/go1.26.md:750

## go-07
Answer: The prefix is `0b` or `0B`, e.g. `0b1011`. Yes, digits of any number literal can be grouped with underscores, e.g. `0b_1010_0110`. An underscore may appear between any two digits, or between the prefix and the first digit. Both features arrived in Go 1.13; if you use modules, the `go.mod` language version must be at least `1.13`.
Sources: doc/go1.13.md:34-57, doc/go1.13.md:70-73

## go-08
Answer: Since Go 1.24. Go 1.23 had only preview support, enabled with `GOEXPERIMENT=aliastypeparams` and not usable across package boundaries. In 1.24 the feature could still be disabled with `GOEXPERIMENT=noaliastypeparams`. Starting with Go 1.28, declaring a generic type alias requires language version Go 1.24 or later; the compiler had mistakenly checked for 1.23.
Sources: doc/go1.24.md:20-25, doc/go1.23.md:38-41, doc/go1.28.md:112-119

## go-09
Answer: Go 1.19 introduced it, and the environment variable is `GOMEMLIMIT` (equivalent to `runtime/debug.SetMemoryLimit`). The limit covers the Go heap and all other runtime-managed memory, but not external memory such as mappings of the binary itself. It is respected even if `GOGC=off`. Small limits, on the order of tens of megabytes or less, are less likely to be respected.
Sources: doc/go1.19.md:149-171

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, shorthand for `local+auto`. Standard toolchains set it in `$GOROOT/go.env`. Repackaged toolchains may change it, and if that file is missing or sets no default, `local` is assumed.

The `toolchain` directive declares the suggested toolchain. It only has an effect when the module is the main module and the default toolchain is older than the suggested one. The mandatory minimum Go version is set by the separate `go` directive.
Sources: doc/toolchain.md:52-56, doc/toolchain.md:127-143, doc/toolchain.md:208-222, ref/mod.md:627-650

## go-11
Answer: Yes, since Go 1.21: `-pgo` defaults to `-pgo=auto`, so PGO is enabled automatically if a profile is present. The `go` command looks for a file named `default.pgo` in the main package's directory. Use `-pgo=<path>` for a different profile, or `-pgo=off` to disable PGO. Before Go 1.21 the default was `-pgo=off`.
Sources: doc/pgo.md:55-71, doc/go1.21.md:181-186

## go-12
Answer: Two idle connections at any given moment. Change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Parameter placeholders vary depending on the DBMS and driver. For example, the `pq` driver for Postgres requires a form like `$1` instead of `?`.
Sources: doc/database/sql-injection.md:23-25, doc/database/querying.md:59-62

## go-14
Answer: No. A pre-release version, such as an alpha or beta, carries no stability guarantees and is not subject to compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:73-79, doc/modules/version-numbers.md:145-158, ref/mod.md:130-133, doc/modules/release-workflow.md:97-101

## go-15
Answer: The directives documented for `go.mod` are `module`, `go`, `toolchain`, `godebug`, `require`, `tool`, `ignore`, `exclude`, `replace` and `retract`. The reference is internally inconsistent: its "Lexical elements" section lists only `module`, `go`, `require`, `replace`, `exclude` and `retract`, and its grammar adds `tool` and `ignore` but omits `toolchain` and `godebug`. All ten have their own directive sections. Exactly one `module` directive is required.
Sources: ref/mod.md:397-398, ref/mod.md:475-485, ref/mod.md:497-500, ref/mod.md:627-677, ref/mod.md:679-882 (section headings), doc/modules/gomod-ref.md:68-671 (section headings)

## go-16
Answer: It tries the next entry in the `GOPROXY` list; if no entries are left, it reports an error.
- After a comma, it falls back only on a 404 or 410 response; other errors are terminal. After a pipe (`|`), it falls back after any error.
- With the default `https://proxy.golang.org,direct`, it falls back to a direct connection to the version control repository.
- If a module is found but none contains the requested package, an error is reported instead.

Sources: ref/mod.md:303-328, ref/mod.md:4467-4506, doc/go1.15.md:103-111

## go-17
Answer: 5 MiB, which is (8 + 1 + 1) MiB × 50 / 100. Yes, the root set (goroutine stacks and global pointers) counts, but only as of Go 1.18; previously only the live heap counted.
Sources: doc/gc-guide.html:433-455, doc/go1.18.md:449-455

## go-18
Answer: `go mod init example/hello`. The general form is `go mod init` followed by the module path.
Sources: doc/tutorial/getting-started.html:103-127

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`, e.g. `go test -fuzz=FuzzFoo`. By default it runs until a failing input is found or you cancel it with Ctrl-C. Add `-fuzztime 30s` to limit the time. `-parallel` (default `$GOMAXPROCS`) and `-fuzzminimizetime` (default 60sec) are also available. Without `-fuzz`, `go test` runs only the seed corpus, including saved failing inputs; to re-run one, use `go test -run=FuzzFoo/<id>`.
Sources: doc/security/fuzz/index.md:97-105, doc/security/fuzz/index.md:162-199, doc/tutorial/fuzz.md:301-317, doc/tutorial/fuzz.md:338-340

## go-20
Answer: NOT DOCUMENTED
The documents never mention Django or Ruby on Rails; they only cover building web applications and services in Go itself (`net/http`, Gin).
Sources: doc/index.html:40-49, doc/articles/wiki/index.html:14, doc/tutorial/index.html:68 (plus a text search of all documents)

## go-21
Answer: NOT DOCUMENTED
The documents never mention Terraform or Ansible; the closest statement is that major cloud infrastructure projects such as Docker and Kubernetes are written in Go.
Sources: doc/faq.md:200-206 (plus a text search of all documents)

## go-22
Answer: NOT DOCUMENTED
A search found no mention of machine learning or blockchain; the FAQ only names areas where Go is used, such as site reliability engineering, large-scale data processing and cloud computing.
Sources: doc/faq.md:194-206 (plus a text search of all documents)

## go-23
Answer: NOT DOCUMENTED
The documents explain what GOGC does, how to set it (`GOGC` or `SetGCPercent`) and how to turn it off (`GOGC=off`), and use 100 as an example value, but never state the default.
Sources: doc/gc-guide.html:416-493, doc/gc-guide.html:1956-2000, doc/go1.18.md:449-455, doc/go1.19.md:151-171

## go-24
Answer: NOT DOCUMENTED
The documents describe `proxy.golang.org` as a public module proxy operated by Google and the first entry in the default `GOPROXY`, but give no count of the modules it serves.
Sources: ref/mod.md:3873-3882, ref/mod.md:4501-4506, doc/modules/managing-dependencies.md:551-567