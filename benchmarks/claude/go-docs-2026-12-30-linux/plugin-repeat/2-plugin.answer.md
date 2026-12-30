## go-01
Answer: No. Go has no ternary `?:` operation. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because it was too often used to create impenetrably complex expressions.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values around on channels so that only one goroutine has access to a value at any given time. The approach can be taken too far: a reference count, for instance, may be best done with a mutex around an integer variable.
Sources: doc/effective_go.html:extracted-lines:1549-1559, doc/faq.md:1297-1306

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map; on a slice it zeroes all the elements.
Sources: doc/go1.21.md:38-50

## go-04
Answer: No, not since Go 1.22, which creates a new variable for each iteration. Before Go 1.22 each iteration used the same variable, so closures shared it. The workaround was to pass the variable as an argument to the closure or to write `v := v` inside the loop.
Sources: doc/faq.md:1446-1518

## go-05
Answer: Since Go 1.25, on Linux, the runtime considers the CPU bandwidth limit of the cgroup containing the process. If that limit is lower than the number of logical CPUs available, `GOMAXPROCS` defaults to the lower limit; the starting default is otherwise the number of logical CPUs. In Kubernetes this limit generally corresponds to the "CPU limit" option, and the "CPU requests" option is ignored. The runtime also periodically updates the value if the CPU count or the limit changes (on all OSes). Both behaviours are disabled if `GOMAXPROCS` is set manually (environment variable or `runtime.GOMAXPROCS` call), or by the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0` respectively.
Sources: doc/go1.25.md:94-121

## go-06
Answer:
- **Go 1.17:** about 5% faster in benchmarks (and about 2% smaller binaries), enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
- **Go 1.18:** extended to `arm64`, `ppc64`/`ppc64le`, and `amd64` on all operating systems, with typical improvements of 10% or more on 64-bit ARM and PowerPC.
- **Go 1.19:** extended to `riscv64`, with typical improvements of 10% or more.

Sources: doc/go1.17.md:373-381, doc/go1.18.md:474-483, doc/go1.19.md:64-67

## go-07
Answer: The prefix is `0b` or `0B`, e.g. `0b1011` (supported since Go 1.13). Yes, digits can be grouped with underscores, e.g. `0b_1010_0110`. An underscore may appear between any two digits or between the literal prefix and the first digit.
Sources: doc/go1.13.md:34-40, doc/go1.13.md:54-57

## go-08
Answer: Since Go 1.24. In that release the feature could still be disabled with `GOEXPERIMENT=noaliastypeparams`. Go 1.23 had only preview support, behind `GOEXPERIMENT=aliastypeparams`. Starting with Go 1.28, declaring a generic type alias is rejected unless the language version is Go 1.24 or later.
Sources: doc/go1.24.md:20-25, doc/go1.23.md:38-41, doc/go1.28.md:110-119

## go-09
Answer: Go 1.19 introduced it, and the `GOMEMLIMIT` environment variable sets it (equivalent to `runtime/debug.SetMemoryLimit`). The limit is respected even if `GOGC=off`.
Sources: doc/go1.19.md:147-171, doc/gc-guide.html:extracted-lines:139-139

## go-10
Answer: The default is `GOTOOLCHAIN=auto` (shorthand for `local+auto`), set in the `$GOROOT/go.env` file of standard toolchains. Repackaged toolchains may change it, and if that file is missing or sets no default, `local` is assumed. The `toolchain` directive in `go.mod` suggests the minimum toolchain. It only has an effect when the module is the main module and the default toolchain is older than the suggested one, and it cannot be lower than the version in the `go` directive.
Sources: doc/toolchain.md:52-56, doc/toolchain.md:205-221, ref/mod.md:627-634, doc/go1.21.md:174-176

## go-11
Answer: Yes, since Go 1.21: the `-pgo` build flag defaults to `-pgo=auto`. The `go` command looks for a file named `default.pgo` in the main package's directory and uses it if present. You can pass another profile with `-pgo=<path>`, or disable PGO with `-pgo=off`. In Go 1.20 PGO was a preview that had to be enabled with the flag.
Sources: doc/go1.21.md:180-186, doc/go1.21.md:260-265, doc/pgo.md:61-65, doc/go1.20.md:151-162

## go-12
Answer: Two idle connections at any given moment. The limit can be changed with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Parameter placeholders vary depending on the DBMS and driver. For example, the pq driver for Postgres requires a placeholder like `$1` instead of `?`.
Sources: doc/database/querying.md:59-62, doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release such as an alpha or beta (`vx.x.x-beta.2`) carries no stability guarantees, and versions with a pre-release suffix are not subject to compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: ref/mod.md:130-133, doc/modules/version-numbers.md:75-79, doc/modules/version-numbers.md:146-149

## go-15
Answer: The reference's list of allowed keywords is `module`, `go`, `require`, `replace`, `exclude` and `retract`. That list is incomplete, because the same reference also documents these `go.mod` directives: `toolchain`, `godebug`, `tool` (since Go 1.24) and `ignore`.
Sources: ref/mod.md:397-398, ref/mod.md:476-485, ref/mod.md:627-645, ref/mod.md:652-667, ref/mod.md:725-729, ref/mod.md:754-773

## go-16
Answer: It tries the next entry in the `GOPROXY` list, and reports an error if no entries are left. The separator determines the fallback:
- **After a comma:** it falls back only on a 404 (Not Found) or 410 (Gone) response; all other errors are terminal.
- **After a pipe (`|`):** it falls back after any error, including timeouts.

With the default `https://proxy.golang.org,direct`, it falls back to a direct connection to the repository. If modules are found but none contain the package, an error is reported instead.
Sources: ref/mod.md:303-311, ref/mod.md:4467-4482, ref/mod.md:4501-4505

## go-17
Answer: 5 MiB, i.e. 50% of the 10 MiB of work (8 + 1 + 1). Yes, the root set (goroutine stacks and global pointers) counts, but only as of Go 1.18; previously only the live heap was counted.
Sources: doc/gc-guide.html:extracted-lines:99-103

## go-18
Answer: `go mod init` followed by the module path; in the tutorial, `go mod init example/hello`.
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test -fuzz=FuzzTestName`, where the value is a regex matching a single fuzz test. By default the package's other tests run first, and fuzzing continues until a failure is found or you cancel it (Ctrl^C). Use `-fuzztime` (e.g. `-fuzztime 10s`) to limit it. Plain `go test` without `-fuzz` runs the fuzz test as a unit test on the seed corpus only.
Sources: doc/security/fuzz/index.md:72-88, doc/security/fuzz/index.md:97-100, doc/security/fuzz/index.md:181-200, doc/tutorial/fuzz.md:304-318

## go-20
Answer: NOT DOCUMENTED
The documents never mention Django or Ruby on Rails; the related material covers only Go itself, such as a RESTful API tutorial with Gin and layout guidance for server projects.
Sources: doc/tutorial/web-service-gin.md:18-19, doc/modules/layout.md:253-259

## go-21
Answer: NOT DOCUMENTED
The documents never mention Terraform or Ansible; the closest passage only notes that cloud infrastructure projects such as Docker and Kubernetes are written in Go.
Sources: doc/faq.md:200-215

## go-22
Answer: NOT DOCUMENTED
Searches found nothing on training machine learning models, and the word "blockchain" does not appear in the documents.
Sources: none

## go-23
Answer: NOT DOCUMENTED
The documents explain what GOGC does, that it is set via the `GOGC` environment variable or `SetGCPercent`, and that `GOGC=off` disables the GC, and they use 100 as an example value, but no passage I found states the default.
Sources: doc/gc-guide.html:extracted-lines:93-111, doc/gc-guide.html:extracted-lines:131-157, doc/go1.19.md:147-171

## go-24
Answer: NOT DOCUMENTED
The documents describe proxy.golang.org as a public Google-run module mirror that the `go` command uses by default, but give no number of modules served.
Sources: doc/modules/managing-dependencies.md:548-568, ref/mod.md:4501-4505, ref/mod.md:3507-3516, doc/go1.13.md:23-30