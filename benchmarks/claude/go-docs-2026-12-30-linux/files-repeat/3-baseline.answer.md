## go-01
Answer: No. Go has no ternary (`?:`) operation. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. It was left out because the operator was too often used to create impenetrably complex expressions.
Sources: doc/faq.md:1522-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values around on channels so that only one goroutine has access to a value at any given time. The approach can be taken too far: for simple cases such as reference counts, a mutex around an integer (or the `sync`/`sync/atomic` packages) may be best.
Sources: doc/effective_go.html:2709-2733; doc/faq.md:1290-1312

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map; on a slice it zeroes all the elements.
Sources: doc/go1.21.md:38-50

## go-04
Answer: No, not since Go 1.22: each iteration creates new variables, so closures no longer share one. Before Go 1.22 the variable was created once and shared by all closures. The workaround there is to pass it as an argument to the closure or to redeclare it with `v := v` inside the loop. `go vet` applies the new semantics to files that require Go 1.22 or newer, through go.mod or a per-file build constraint.
Sources: doc/go1.22.md:28-32, 131-143; doc/faq.md:1444-1518; doc/effective_go.html:2888-2892

## go-05
Answer: Since Go 1.25, on Linux, the runtime considers the CPU bandwidth limit of the cgroup containing the process. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit; otherwise it defaults to the number of logical CPUs. In Kubernetes the cgroup limit generally corresponds to the "CPU limit" option, and the **"CPU requests"** option is ignored. On all OSes the runtime also updates the value periodically if the CPU count or cgroup limit changes. Both behaviours are disabled if `GOMAXPROCS` is set manually (environment variable or `runtime.GOMAXPROCS` call), or with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0` respectively.
Sources: doc/go1.25.md:96-121

## go-06
Answer: About 5% faster in Go 1.17, on benchmarks of a representative set of packages and programs, with binaries typically about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Later expansions:
- Go 1.18: `amd64` on all operating systems, plus `arm64`, `ppc64` and `ppc64le`, with typical gains of 10% or more on 64-bit ARM and PowerPC.
- Go 1.19: `riscv64`, typically 10% or more.
- Go 1.22: `loong64` (no figure given).
- Go 1.26: `s390x` (no figure given).

Sources: doc/go1.17.md:373-392; doc/go1.18.md:474-488; doc/go1.19.md:62-67; doc/go1.22.md:881-884; doc/go1.26.md:746-750

## go-07
Answer: The prefix is `0b` or `0B`, e.g. `0b1011`. Yes, digits can be grouped with underscores, e.g. `0b_1010_0110`; an underscore may appear between any two digits or between the prefix and the first digit. Both came in Go 1.13, so if you use modules, the language version in `go.mod` must be at least 1.13.
Sources: doc/go1.13.md:34-57, 70-73

## go-08
Answer: Since Go 1.24. Go 1.23 had only preview support, with `GOEXPERIMENT=aliastypeparams` and not across package boundaries. In 1.24 the feature could still be disabled with `GOEXPERIMENT=noaliastypeparams`. According to the draft Go 1.28 notes, declaring a generic type alias will require language version Go 1.24 or later, because the compiler had mistakenly checked for 1.23.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:38-41; doc/go1.28.md:10-13, 110-119

## go-09
Answer: Go 1.19 introduced it, and the environment variable is `GOMEMLIMIT`. The equivalent API is `runtime/debug.SetMemoryLimit`. The limit is respected even with `GOGC=off`, but small limits (tens of megabytes or less) are less likely to be respected.
Sources: doc/go1.19.md:149-171; doc/gc-guide.html:640-647

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, shorthand for `local+auto`, which allows switching to a newer toolchain when needed. It is set in `$GOROOT/go.env`; repackaged toolchains may change it, and if that file is missing or sets no default, `local` is assumed. The `toolchain` directive suggests the minimum toolchain. It only has an effect when the module is the main module and the default toolchain is older than the suggested one. (The `go` directive sets the strict minimum Go version.)
Sources: doc/toolchain.md:52-56, 134-146, 205-222; ref/mod.md:627-637; doc/go1.21.md:174-176

## go-11
Answer: Yes, since Go 1.21: `-pgo` defaults to `-pgo=auto`, which enables PGO when a file named `default.pgo` (a pprof CPU profile) is present in the main package's directory. `-pgo=off` disables it, and `-pgo=<path>` uses a specific profile. Before Go 1.21 the default was `-pgo=off`.
Sources: doc/pgo.md:55-71; doc/go1.21.md:180-186

## go-12
Answer: Two. Change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Parameter placeholders vary depending on the DBMS and driver. For example, the `pq` driver for Postgres takes `$1` instead of `?`.
Sources: doc/database/sql-injection.md:23-25; doc/database/querying.md:59-62; doc/database/prepared-statements.md:9-12

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` carries no stability guarantees. Versions with a pre-release suffix are considered unstable and are not subject to compatibility requirements; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:74-78, 145-149; ref/mod.md:130-133

## go-15
Answer: The reference describes ten directives: `module`, `go`, `toolchain`, `godebug`, `require`, `tool` (since Go 1.24), `ignore`, `exclude`, `replace` and `retract`. The documentation is inconsistent here: the "Lexical elements" section lists only `module`, `go`, `require`, `replace`, `exclude` and `retract` as allowed keywords, and the grammar adds `tool` and `ignore` but omits `toolchain` and `godebug`. All four have their own directive sections.
Sources: ref/mod.md:397-398, 475-485, 497-503, 551-619, 627-650, 652-677, 679-712, 725-752, 754-782, 784-786, 823, 882

## go-16
Answer: It tries the next entry in the `GOPROXY` list; if no entries are left, it reports an error.
- If modules are found but none contains the package, that is an error, with no fallback.
- After a comma, fallback happens only on a 404 or 410 response; other errors are terminal. After a pipe (`|`), it falls back after any error.
- With the default `https://proxy.golang.org,direct`, the next step is a direct connection to the version control repository.

Sources: ref/mod.md:294-328, 4464-4511

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB made up of 8 MiB live heap plus 2 MiB of GC roots. Yes, the root set counts, but only as of Go 1.18; previously only the live heap was counted.
Sources: doc/gc-guide.html:433-455

## go-18
Answer: `go mod init`, given the module path; in the tutorial, `go mod init example/hello`.
Sources: doc/tutorial/getting-started.html:103-127

## go-19
Answer: Run `go test -fuzz=FuzzTestName`, e.g. `go test -fuzz=Fuzz`. The value is a regex that must match a single fuzz test. By default it runs until a failing input is found or you cancel with Ctrl-C; limit it with `-fuzztime`, e.g. `-fuzztime 30s`. Plain `go test` (or `go test -run=FuzzReverse`) only runs the seed corpus as a unit test, without fuzzing.
Sources: doc/security/fuzz/index.md:72-100, 179-199; doc/tutorial/fuzz.md:293-317, 676-696

## go-20
Answer: NOT DOCUMENTED. The documents never mention Django or Ruby on Rails; the nearest material is a tutorial on writing a web service with Go and Gin, and a suggested layout for server projects.
Sources: doc/tutorial/web-service-gin.md:7, 583-584; doc/modules/layout.md:253-288 (whole folder searched)

## go-21
Answer: NOT DOCUMENTED. The documents never mention Terraform or Ansible; they only note that cloud infrastructure projects such as Docker and Kubernetes are written in Go.
Sources: doc/faq.md:200-206 (whole folder searched)

## go-22
Answer: NOT DOCUMENTED. A search of the documents found nothing on training machine learning models or running blockchain nodes.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains what GOGC does, uses 100 as an example value, and says how to set it (`GOGC` environment variable or `SetGCPercent`) or turn it off (`GOGC=off`), but never states the default.
Sources: doc/gc-guide.html:416-493; doc/go1.19.md:159-164; doc/go1.28.md:90-91

## go-24
Answer: NOT DOCUMENTED. The documents describe `proxy.golang.org` as a public module proxy operated by Google and the first entry in the default `GOPROXY`, but give no number of modules served.
Sources: ref/mod.md:3866-3885, 4500-4507; doc/modules/managing-dependencies.md:551