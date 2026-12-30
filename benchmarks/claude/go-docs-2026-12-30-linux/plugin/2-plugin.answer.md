## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because it was too often used to create impenetrably complex expressions.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values over channels so that only one goroutine has access to a value at any given time. This can be taken too far: a reference count, for instance, may be best done with a mutex around an integer.
Sources: doc/effective_go.html:extracted-lines:1549-1559; doc/faq.md:1297-1306

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map. On a slice, it zeroes all the elements.
Sources: doc/go1.21.md:38-50

## go-04
Answer: No, not since Go 1.22: each iteration creates new variables, so closures no longer share one. Before Go 1.22 the loop variable was created once and shared. The workaround there was to pass it as an argument to the closure or write `v := v` inside the loop.
Sources: doc/go1.22.md:26-32; doc/faq.md:1446-1518

## go-05
Answer: Since Go 1.25, on Linux, the runtime considers the CPU bandwidth limit of the cgroup containing the process (generally the Kubernetes "CPU limit").
- If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. Otherwise the default is the number of logical CPUs.
- The Kubernetes "CPU requests" option is ignored.
- The runtime periodically updates the value if the CPU count or the cgroup limit changes.
- Both behaviors are disabled if `GOMAXPROCS` is set manually (environment variable or `runtime.GOMAXPROCS` call). They can also be disabled with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0` respectively.

Sources: doc/go1.25.md:94-121

## go-06
Answer: In Go 1.17, benchmarks showed improvements of about 5%, plus a typical binary size reduction of about 2%. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).

Later releases expanded it:
- Go 1.18 added 64-bit ARM (`arm64`), 64-bit PowerPC (`ppc64`, `ppc64le`), and `amd64` on all operating systems. ARM and PowerPC typically gained 10% or more.
- Go 1.19 added `riscv64`, typically 10% or more.
- Go 1.22 added `loong64`, and Go 1.26 added `s390x`.

Sources: doc/go1.17.md:373-381; doc/go1.18.md:474-483; doc/go1.19.md:64-67; doc/go1.22.md:883-884; doc/go1.26.md:750

## go-07
Answer: The prefix is `0b` or `0B`, e.g. `0b1011` (since Go 1.13). Yes, digits of any number literal can be grouped with underscores, e.g. `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the literal prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. Go 1.23 had only preview support via `GOEXPERIMENT=aliastypeparams`. In Go 1.24 the feature could still be disabled with `GOEXPERIMENT=noaliastypeparams`, a setting due to be removed for Go 1.25.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:38-41

## go-09
Answer: Go 1.19 introduced it, and the `GOMEMLIMIT` environment variable sets it (equivalent to `runtime/debug.SetMemoryLimit`). The limit is respected even with `GOGC=off`. Small limits, on the order of tens of megabytes or less, are less likely to be respected.
Sources: doc/go1.19.md:147-171; doc/gc-guide.html:extracted-lines:139

## go-10
Answer: The default is `GOTOOLCHAIN=auto` (shorthand for `local+auto`), set in `$GOROOT/go.env` of standard toolchains. Repackaged toolchains may change it, and if the file is missing or sets no default, `local` is assumed.

The `toolchain` directive suggests a minimum toolchain. It only takes effect when the module is the main module and the default toolchain is older than the suggested one. The strict minimum Go version is set by the separate `go` directive.
Sources: doc/toolchain.md:52-53; doc/toolchain.md:205-221; doc/go1.21.md:174-176; ref/mod.md:629-634; ref/mod.md:557-559

## go-11
Answer: Yes, since Go 1.21: `-pgo` defaults to `-pgo=auto`. The `go` command looks for a file named `default.pgo` in the main package's directory and applies PGO only if it is present. `-pgo=off` disables PGO, and `-pgo=<path>` selects another profile. In Go 1.20 PGO was a preview that had to be enabled with the `-pgo` flag.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-265; doc/pgo.md:61-65; doc/go1.20.md:151-162; doc/go1.20.md:280-288

## go-12
Answer: Two idle connections by default. Change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Parameter placeholders vary with the DBMS and driver. For example, the `pq` driver for Postgres requires `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as an alpha or beta (e.g. `vx.x.x-beta.2`) carries no stability guarantees. The backward compatibility guarantee is stated for minor and patch releases, and a v1 or above version number signals stability "with exceptions for its pre-release versions".
Sources: doc/modules/version-numbers.md:62-78; doc/modules/version-numbers.md:148-151; doc/modules/version-numbers.md:207-208; doc/modules/release-workflow.md:99-101

## go-15
Answer: The documented directives are `module`, `go`, `toolchain`, `godebug`, `tool`, `ignore`, `require`, `exclude`, `replace` and `retract`.

The reference is inconsistent about this:
- Its "allowed keywords" sentence lists only `module`, `go`, `require`, `replace`, `exclude` and `retract`.
- Its grammar adds `tool` and `ignore` but omits `toolchain` and `godebug`.
- All four extra directives have their own sections under `go.mod` files.

Sources: ref/mod.md:397-398; ref/mod.md:471-485; ref/mod.md:629-650; ref/mod.md:654-677; ref/mod.md:727-752; ref/mod.md:756-782

## go-16
Answer: It tries the next entry in the `GOPROXY` list, and reports an error if no entries are left.
- For each entry, it requests the latest version of every module path that might provide the package.
- After a comma, it falls back only on a 404 or 410 response; other errors are terminal. After a pipe (`|`), it falls back after any error, including timeouts.
- If modules are found but none contains the package, it reports an error rather than moving on.
- With the default `https://proxy.golang.org,direct`, the fallback is a direct connection to the repository.

Sources: ref/mod.md:303-328; ref/mod.md:2895-2903; ref/mod.md:4467-4481; ref/mod.md:3755-3759

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 + 1 + 1). Yes, the root set (goroutine stacks and global pointers) counts, but only as of Go 1.18; previously only the live heap counted. Formula: new heap memory = (live heap + GC roots) × GOGC / 100.
Sources: doc/gc-guide.html:extracted-lines:99-103; doc/gc-guide.html:extracted-lines:535-541

## go-18
Answer: `go mod init`, given your module's path as the name. In the tutorial it is `go mod init example/hello`.
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`, e.g. `go test -fuzz=Fuzz`.
- By default it runs indefinitely unless a failure occurs. Use `-fuzztime` (e.g. `-fuzztime 10s`) to limit it.
- `-fuzzminimizetime` (default 60sec) and `-parallel` (default `$GOMAXPROCS`) are also available.
- To run a fuzz test on its seed corpus without fuzzing, use plain `go test` or `go test -run=FuzzReverse`.

Sources: doc/security/fuzz/index.md:181-199; doc/tutorial/fuzz.md:300-316

## go-20
Answer: NOT DOCUMENTED. Django and Ruby on Rails appear nowhere in the documents, which only cover building web services in Go itself, e.g. with the Gin framework or `net/http`.
Sources: doc/tutorial/web-service-gin.md:6-35; doc/articles/wiki/index.html:extracted-lines:1-15; doc/modules/layout.md:253-259

## go-21
Answer: NOT DOCUMENTED. Terraform and Ansible appear nowhere in the documents; the closest mention is that Docker and Kubernetes are cloud infrastructure projects written in Go.
Sources: doc/faq.md:202-219

## go-22
Answer: NOT DOCUMENTED. The search found nothing on training machine learning models, and the word "blockchain" does not appear in the documents.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains that GOGC is set through the `GOGC` environment variable or `SetGCPercent`, and uses 100 in its examples, but the passages I found never state that 100 is the default.
Sources: doc/gc-guide.html:extracted-lines:93-119; doc/gc-guide.html:extracted-lines:157; doc/gc-guide.html:extracted-lines:527-541

## go-24
Answer: NOT DOCUMENTED. The documents say only that proxy.golang.org is a public, Google-run module mirror used by default, with no count of the modules it serves.
Sources: doc/modules/managing-dependencies.md:548-568; ref/mod.md:3875-3887