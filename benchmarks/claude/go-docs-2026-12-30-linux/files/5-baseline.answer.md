## go-01
Answer: No. Go has no `?:` (ternary) operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left it out because it was too often used to create impenetrably complex expressions.
Sources: doc/faq.md:1522-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." Pass shared values around on channels, so that only one goroutine has access to a value at any given time. The approach can be taken too far: reference counts, for instance, may be best done with a mutex around an integer. The `sync` and `sync/atomic` packages suit such simple tasks.
Sources: doc/faq.md:1290-1310; doc/effective_go.html:2715-2733

## go-03
Answer: Go 1.21 added the built-in `clear`. On a map it deletes all elements. On a slice it zeroes all elements.
Sources: doc/go1.21.md:38-50

## go-04
Answer: No, not since Go 1.22: each iteration of a `for` loop creates new variables, so closures no longer share one. Before Go 1.22 the variable was created once and shared by all closures. The workaround there was to pass it as an argument to the closure or to redeclare it with `v := v`.
Sources: doc/go1.22.md:26-32; doc/faq.md:1444-1518; doc/effective_go.html:2888-2892

## go-05
Answer: Since Go 1.25, on Linux, the runtime considers the CPU bandwidth limit of the cgroup containing the process. If that limit is lower than the number of logical CPUs available, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this generally corresponds to the "CPU limit" option; the "CPU requests" option is ignored.
- On all OSes, the runtime also updates `GOMAXPROCS` periodically if the CPU count or cgroup limit changes.
- Both behaviors are disabled if `GOMAXPROCS` is set manually (environment variable or `runtime.GOMAXPROCS` call). They can also be disabled with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`, respectively.
- Before 1.25, the default was the number of logical CPUs at startup.

Sources: doc/go1.25.md:96-121

## go-06
Answer: Go 1.17 showed performance improvements of about 5% (and binaries typically about 2% smaller), enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`). Go 1.18 extended it to `arm64`, `ppc64`, `ppc64le`, and `amd64` on all operating systems, with typical improvements of 10% or more on 64-bit ARM and PowerPC. Later releases added `riscv64` (1.19), `loong64` (1.22) and `s390x` (1.26).
Sources: doc/go1.17.md:373-392; doc/go1.18.md:474-483; doc/go1.19.md:65-66; doc/go1.22.md:884; doc/go1.26.md:750

## go-07
Answer: The prefix is `0b` or `0B`, e.g. `0b1011` (Go 1.13). Yes, the digits of any number literal can be grouped with underscores, e.g. `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the literal prefix and the first digit.
Sources: doc/go1.13.md:32-57

## go-08
Answer: Go 1.24. Go 1.23 had only preview support, behind `GOEXPERIMENT=aliastypeparams`. In 1.24 the feature could still be disabled with `GOEXPERIMENT=noaliastypeparams`. Starting with Go 1.28, declaring a generic type alias requires language version Go 1.24 or later, so packages targeting `go 1.23` that declare one are rejected.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:39-40; doc/go1.28.md:112-119

## go-09
Answer: Go 1.19 introduced it, and the `GOMEMLIMIT` environment variable sets it. The equivalent API is `runtime/debug.SetMemoryLimit`. The limit is respected even with `GOGC=off`.
Sources: doc/go1.19.md:151-172; doc/gc-guide.html:640-647

## go-10
Answer: The default is `GOTOOLCHAIN=auto` (shorthand for `local+auto`), set in `$GOROOT/go.env` of standard toolchains. Repackaged toolchains may change it, and if that file is missing or sets no default, `local` is assumed. The `toolchain` directive suggests the toolchain. It only takes effect when the module is the main module and the default toolchain is older than the suggested one. The separate `go` directive sets the minimum *required* Go version.
Sources: doc/toolchain.md:52, 127-143, 208-222; doc/go1.21.md:174-176; ref/mod.md:627-636; doc/modules/gomod-ref.md:219-223

## go-11
Answer: Yes, since Go 1.21: `-pgo` defaults to `-pgo=auto`, which enables PGO when a file named `default.pgo` is present in the main package's directory. Without that file, you can pass a path (`go build -pgo=/tmp/foo.pprof`), and `-pgo=off` disables PGO. Before Go 1.21 the default was `-pgo=off`.
Sources: doc/pgo.md:53-71; doc/go1.21.md:181-187

## go-12
Answer: Two idle connections at any given moment. Change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Parameter placeholders vary depending on the DBMS and driver. For example, the pq driver for Postgres takes a form such as `$1` instead of `?`.
Sources: doc/database/sql-injection.md:23-25; doc/database/prepared-statements.md:9-12; doc/database/querying.md:59-62

## go-14
Answer: No. A pre-release such as an alpha or beta (e.g. `vx.x.x-beta.2`) carries no stability guarantees. Pre-release versions are considered unstable and are not assumed to be compatible with other versions.
Sources: doc/modules/version-numbers.md:146-155; doc/modules/release-workflow.md:99-101; ref/mod.md:4772-4776

## go-15
Answer: `module`, `go`, `toolchain`, `godebug`, `require`, `tool`, `ignore`, `exclude`, `replace` and `retract`. Each has its own section in the module reference and the go.mod reference. The documents are inconsistent here: the "Lexical elements" passage lists only `module`, `go`, `require`, `replace`, `exclude` and `retract`, and the top-level grammar adds `tool` and `ignore` but omits `toolchain` and `godebug`.
Sources: ref/mod.md:397-398, 475-485, 497-950 (directive section headings and grammar); doc/modules/gomod-ref.md:68-718 (section headings)

## go-16
Answer: It tries the next entry in the `GOPROXY` list; if no entries are left, it reports an error.
- With a comma-separated list, fallback happens only if the proxy responds with 404 or 410. With a pipe separator, the next URL is tried regardless of the HTTP error code.
- With the default `https://proxy.golang.org,direct`, the next step is connecting directly to the version control system.
- If modules are found but none contains the package, an error is reported rather than falling through.

Sources: ref/mod.md:303-328, 3726-3742, 3873-3888; doc/modules/managing-dependencies.md:575-589

## go-17
Answer: 5 MiB, i.e. 50% of (8 + 1 + 1) = 10 MiB. Yes, the root set (goroutine stacks and global pointers) counts, but only as of Go 1.18; previously only the live heap counted. Formula: Target heap memory = Live heap + (Live heap + GC roots) * GOGC / 100. The target is only a target, so a cycle may not finish exactly there.
Sources: doc/gc-guide.html:430-455, 469-472

## go-18
Answer: `go mod init` with the module path; in the tutorial, `go mod init example/hello`.
Sources: doc/tutorial/getting-started.html:103-127

## go-19
Answer: Run `go test -fuzz=FuzzTestName`, where the value is a regex matching a single fuzz test. Plain `go test` only runs the seed corpus as a unit test. By default, the package's other tests run first, and fuzzing then continues until a failing input is found or you cancel with Ctrl-C. Use `-fuzztime` to limit it, e.g. `go test -fuzz=Fuzz -fuzztime 30s`.
Sources: doc/security/fuzz/index.md:72-101, 179-199; doc/tutorial/fuzz.md:676-699

## go-20
Answer: NOT DOCUMENTED. A search for Django and Rails found no mention of either framework, and no deployment procedure involving them turned up.
Sources: none

## go-21
Answer: NOT DOCUMENTED. A search for Terraform, Ansible and provisioning found nothing; the FAQ only notes that cloud infrastructure projects such as Docker and Kubernetes are written in Go.
Sources: doc/faq.md:199-206

## go-22
Answer: NOT DOCUMENTED. A search for machine learning and blockchain terms found no guidance on training models or running a blockchain node.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains what GOGC does, how to set it (the `GOGC` environment variable or `SetGCPercent`) and how to turn it off, and uses 100 as an example value, but never states a default.
Sources: doc/gc-guide.html:416-493; doc/go1.19.md:151-172

## go-24
Answer: NOT DOCUMENTED. The documents only describe `proxy.golang.org` as a public module proxy (mirror) run by Google and used first by default; they give no module count.
Sources: ref/mod.md:3873-3888; doc/modules/managing-dependencies.md:560-568