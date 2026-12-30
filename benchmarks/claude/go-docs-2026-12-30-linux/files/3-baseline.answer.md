I've finished searching the docs and checking the passages; here are the answers.

## go-01
Answer: No. Go has no ternary operation (`?:`). Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because it was too often used to create impenetrably complex expressions.
Sources: doc/faq.md:1522-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values around on channels so that only one goroutine has access to a value at any given time. This can be taken too far: reference counts, for instance, may be best done with a mutex around an integer variable.
Sources: doc/effective_go.html:2709-2733; doc/faq.md:1297-1312

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map; for a slice, it zeroes all elements.
Sources: doc/go1.21.md:38-50

## go-04
Answer: No, not since Go 1.22: each iteration of the loop creates new variables. Before 1.22, the variables were created once and updated by each iteration, so closures shared them. The workaround was to pass the variable as an argument to the closure or write `v := v` inside the loop.
Sources: doc/go1.22.md:26-32; doc/faq.md:1444-1518

## go-05
Answer: Since Go 1.25, on Linux, the runtime considers the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs available, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this generally corresponds to the "CPU limit" option; the "CPU requests" option is ignored.
- On all OSes, the runtime also periodically updates `GOMAXPROCS` if the logical CPU count or the cgroup limit changes.
- Both behaviors are disabled automatically if `GOMAXPROCS` is set manually (environment variable or `runtime.GOMAXPROCS` call). They can also be disabled with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`, respectively.
- Before 1.25, the default was the number of logical CPUs at startup.

Sources: doc/go1.25.md:96-121

## go-06
Answer: About 5% faster in Go 1.17 on a representative set of packages and programs, with binaries typically about 2% smaller. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).

Later releases expanded support:
- Go 1.18: amd64 on all operating systems, plus `arm64`, `ppc64` and `ppc64le`, with typical improvements of 10% or more on the 64-bit ARM and PowerPC systems.
- Go 1.19: `riscv64`, typically 10% or more.
- Go 1.26: `s390x`; the note there gives no speedup figure.

Sources: doc/go1.17.md:374-381; doc/go1.18.md:475-483; doc/go1.19.md:65-67; doc/go1.26.md:750

## go-07
Answer: The prefix `0b` or `0B`, e.g. `0b1011`. Yes, digits can be grouped with underscores, e.g. `0b_1010_0110`. An underscore may appear between any two digits or between the prefix and the first digit. Both were introduced in Go 1.13; if you use modules, the language version in `go.mod` must be at least `1.13`.
Sources: doc/go1.13.md:34-57, doc/go1.13.md:70-73

## go-08
Answer: Since Go 1.24 (Go 1.23 had only preview support). In 1.24 the feature could be disabled with `GOEXPERIMENT=noaliastypeparams`, a setting slated for removal in Go 1.25. Starting with Go 1.28, declaring a generic type alias requires language version Go 1.24 or later; earlier compilers mistakenly checked for 1.23.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:39; doc/go1.28.md:112-119

## go-09
Answer: Go 1.19 introduced it, and the `GOMEMLIMIT` environment variable sets it. The equivalent API is `runtime/debug.SetMemoryLimit`. The limit is respected even if `GOGC=off`, but small limits (tens of megabytes or less) are less likely to be respected.
Sources: doc/go1.19.md:151-171; doc/gc-guide.html:641-647

## go-10
Answer: The default is `GOTOOLCHAIN=auto` (shorthand for `local+auto`), set in `$GOROOT/go.env` in standard toolchains. Repackaged toolchains may change it, and if `go.env` is missing or sets no default, the `go` command assumes `local`. The `toolchain` directive suggests the minimum toolchain, whereas the `go` line is the strict minimum requirement. The `toolchain` directive only has an effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:52-56, doc/toolchain.md:134-143, doc/toolchain.md:208-222; doc/go1.21.md:171-176; ref/mod.md:627-644

## go-11
Answer: Yes, since Go 1.21: `-pgo` defaults to `-pgo=auto`, so PGO is enabled when a profile is present. The `go` command looks for a file named `default.pgo` in the main package's directory. Use `-pgo=<path>` to select another profile or `-pgo=off` to disable PGO. Before Go 1.21 the default was `-pgo=off`.
Sources: doc/pgo.md:55-71; doc/go1.21.md:181-186, doc/go1.21.md:260-265

## go-12
Answer: Two idle connections at any given moment. Change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Parameter placeholders vary depending on the DBMS and driver. For example, the pq driver for Postgres accepts a form such as `$1` instead of `?`.
Sources: doc/database/sql-injection.md:23-25; doc/database/prepared-statements.md:9-12; doc/database/querying.md:59-62

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` signals a pre-release milestone and "carries no stability guarantees". Backward compatibility is guaranteed only for minor and patch versions.
Sources: doc/modules/version-numbers.md:59-79, doc/modules/version-numbers.md:145-158

## go-15
Answer: The reference documents these directives: `module`, `go`, `toolchain`, `godebug`, `require`, `tool`, `ignore`, `exclude`, `replace` and `retract`. The docs are inconsistent here: the "Lexical elements" section lists only `module`, `go`, `require`, `replace`, `exclude` and `retract` as allowed keywords. The grammar adds `tool` and `ignore`, while `toolchain` and `godebug` are defined in their own sections.
Sources: ref/mod.md:397-398, ref/mod.md:475-484, ref/mod.md:503, ref/mod.md:617, ref/mod.md:627-644, ref/mod.md:662, ref/mod.md:710, ref/mod.md:739, ref/mod.md:768, ref/mod.md:808, ref/mod.md:863, ref/mod.md:950; doc/modules/gomod-ref.md:219-292, doc/modules/gomod-ref.md:671-726

## go-16
Answer: It tries the next entry in the `GOPROXY` list; if no entries are left, it reports an error.
- After a comma, it falls back only on a 404 (Not Found) or 410 (Gone) response. After a pipe (`|`), it falls back on any error.
- If the proxy has one or more matching modules but none contains the requested package, an error is reported instead of falling back.
- With the default `https://proxy.golang.org,direct`, the next step is a direct connection to the repository.

Sources: ref/mod.md:303-328, ref/mod.md:2888-2906, ref/mod.md:3756-3757, ref/mod.md:3875-3885

## go-17
Answer: 5 MiB, i.e. 50% of the 10 MiB of work (8 + 1 + 1). Yes, the root set (goroutine stacks and global pointers) counts, but only as of Go 1.18; previously only the live heap counted. The formula is: target heap = live heap + (live heap + GC roots) × GOGC / 100.
Sources: doc/gc-guide.html:433-455

## go-18
Answer: `go mod init example/hello`, i.e. `go mod init` followed by the module path.
Sources: doc/tutorial/getting-started.html:103-126

## go-19
Answer: Run `go test -fuzz=FuzzTestName`, where the value is a regex matching a single fuzz test.
- By default, the package's other tests run first, and fuzzing then continues until a failing input is found or you cancel with Ctrl-C.
- Add `-fuzztime` to limit it, e.g. `go test -fuzz=Fuzz -fuzztime 30s`.
- Plain `go test`, without `-fuzz`, only runs the seed corpus as a unit test.

Sources: doc/security/fuzz/index.md:72-100, doc/security/fuzz/index.md:182-194; doc/tutorial/fuzz.md:304-315, doc/tutorial/fuzz.md:676-699

## go-20
Answer: NOT DOCUMENTED
A search of the documentation found no mention of Django or Ruby on Rails.
Sources: none

## go-21
Answer: NOT DOCUMENTED
A search found no mention of Terraform or Ansible; the FAQ only notes that cloud infrastructure projects such as Docker and Kubernetes are written in Go.
Sources: doc/faq.md:200-206

## go-22
Answer: NOT DOCUMENTED
A search of the documentation found no mention of machine learning or blockchain.
Sources: none

## go-23
Answer: NOT DOCUMENTED
The docs explain what GOGC does, how to set it (the `GOGC` environment variable or `SetGCPercent`) and how to turn it off (`GOGC=off`), and use 100 as an example value, but never state the default.
Sources: doc/gc-guide.html:416-493, doc/gc-guide.html:631-638; doc/go1.19.md:159-164; doc/go1.18.md:449-455

## go-24
Answer: NOT DOCUMENTED
The docs describe `proxy.golang.org` as a public module proxy operated by Google and the default first `GOPROXY` entry, but give no count of the modules it serves.
Sources: ref/mod.md:3510-3511, ref/mod.md:3875-3885; doc/modules/managing-dependencies.md:551-567