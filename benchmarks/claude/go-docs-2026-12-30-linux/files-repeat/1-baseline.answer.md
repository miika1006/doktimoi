I've finished checking the docs, and here are the 24 answers.

## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because it was too often used to create impenetrably complex expressions.
Sources: doc/faq.md:1522-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values over channels so that only one goroutine has access to a value at any given time. The docs add that this can be taken too far: a mutex around an integer may be best for reference counts, and `sync` and `sync/atomic` are good for simple tasks.
Sources: doc/effective_go.html:2709-2733; doc/faq.md:1285-1312

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map; on a slice, it zeroes all elements.
Sources: doc/go1.21.md:36-50

## go-04
Answer: Not since Go 1.22, where each iteration of a `for` loop creates new variables. Before Go 1.22, all iterations shared one variable, so closures could see a later value. The workaround was to pass the variable as an argument to the closure or write `v := v` inside the loop.
Sources: doc/go1.22.md:26-32; doc/faq.md:1444-1518

## go-05
Answer: Since Go 1.25, on Linux, the runtime considers the CPU bandwidth limit of the cgroup containing the process. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this generally corresponds to the "CPU limit" option; the "CPU requests" option is ignored.
- On all OSes, the runtime periodically updates the value if the logical CPU count or cgroup limit changes.
- Both behaviors are disabled if `GOMAXPROCS` is set manually (environment variable or `runtime.GOMAXPROCS` call). They can also be disabled with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`, respectively.
- Before 1.25, the default was the number of logical CPUs available at startup.

Sources: doc/go1.25.md:96-121

## go-06
Answer: About 5% faster in Go 1.17, on benchmarks of a representative set of Go packages and programs, with binaries typically about 2% smaller. Go 1.17 enabled it for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).

Later releases expanded it:
- **Go 1.18:** `amd64` on all operating systems, plus `arm64`, `ppc64` and `ppc64le`, with typical improvements of 10% or more on 64-bit ARM and PowerPC.
- **Go 1.19:** `riscv64`, typically 10% or more.
- **Go 1.22:** `loong64`.
- **Go 1.26:** `s390x`.

Sources: doc/go1.17.md:373-392; doc/go1.18.md:474-483; doc/go1.19.md:62-67; doc/go1.22.md:884; doc/go1.26.md:750

## go-07
Answer: The prefix is `0b` or `0B`, e.g. `0b1011`. Yes, digits of any number literal can be grouped with underscores, e.g. `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits or between the prefix and the first digit. Both features arrived in Go 1.13; if you use modules and `go.mod` specifies a language version, it must be at least `1.13`.
Sources: doc/go1.13.md:32-73

## go-08
Answer: Since Go 1.24. Go 1.23 had only preview support, enabled with `GOEXPERIMENT=aliastypeparams` and not working across package boundaries. In 1.24 the feature could still be disabled with `GOEXPERIMENT=noaliastypeparams`. The draft Go 1.28 notes say that declaring a generic type alias will require language version Go 1.24 or later.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:38-41; doc/go1.28.md:12-13,110-119

## go-09
Answer: Go 1.19 introduced it, and the `GOMEMLIMIT` environment variable sets it. The equivalent API is `runtime/debug.SetMemoryLimit`. The limit is respected even with `GOGC=off`, but small limits (tens of megabytes or less) are less likely to be respected.
Sources: doc/go1.19.md:149-171; doc/gc-guide.html:640-647

## go-10
Answer: The default is `GOTOOLCHAIN=auto` (shorthand for `local+auto`), set in `$GOROOT/go.env` in standard toolchains. Repackaged toolchains may change it, and if `go.env` is missing or sets no default, the `go` command assumes `local`.

The `toolchain` directive suggests a minimum toolchain. It only has an effect when the module is the main module and the default toolchain is older than the suggested one. The `go` directive, by contrast, sets the strict minimum required version.
Sources: doc/toolchain.md:52-56,127-146,205-222; ref/mod.md:627-639; doc/go1.21.md:174-176

## go-11
Answer: Yes, since Go 1.21, provided a profile exists: `-pgo` defaults to `auto`, which enables PGO when a pprof CPU profile named `default.pgo` is in the main package's directory. Use `-pgo=<path>` to choose another profile or `-pgo=off` to disable PGO. Before Go 1.21 the default was `-pgo=off`.
Sources: doc/pgo.md:53-71; doc/go1.21.md:180-186,260-265

## go-12
Answer: Two. Change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Parameter placeholders vary depending on the DBMS and driver. For example, the `pq` driver for Postgres uses a form like `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/sql-injection.md:23-25; doc/database/prepared-statements.md:9-12

## go-14
Answer: No. A pre-release version, such as an alpha or beta (`vx.x.x-beta.2`), carries no stability guarantees. The module reference adds that `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:73-79,145-158; ref/mod.md:133

## go-15
Answer: The reference documents these directives: `module`, `go`, `toolchain`, `godebug`, `require`, `tool` (since Go 1.24), `ignore`, `exclude`, `replace` and `retract`.

The reference is not consistent with itself. Its "Allowed keywords" sentence lists only `module`, `go`, `require`, `replace`, `exclude` and `retract`. Its top-level grammar adds `tool` and `ignore` but omits `toolchain` and `godebug`, which have their own directive sections.
Sources: ref/mod.md:397-398,475-485,497-970

## go-16
Answer: It tries the next entry in the `GOPROXY` list; if no entries are left, it reports an error. With the default `https://proxy.golang.org,direct`, that means falling back to a direct connection to the version control repository.
- **Comma after the proxy URL:** it falls back only on a 404 or 410 response; other errors are terminal.
- **Pipe (`|`) after the proxy URL:** it falls back after any error, including timeouts.
- **Exception:** if modules are found but none contains the requested package, it reports an error.

Sources: ref/mod.md:303-328,2895-2906,4467-4505

## go-17
Answer: 5 MiB: (8 + 1 + 1) MiB × 50/100. By the guide's formula, that gives a target heap of 8 + 5 = 13 MiB. Yes, the root set (stacks and globals) counts, but only as of Go 1.18; previously only the live heap counted.
Sources: doc/gc-guide.html:429-455

## go-18
Answer: `go mod init`, followed by the module path. The tutorial uses `go mod init example/hello`.
Sources: doc/tutorial/getting-started.html:92-128

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`, e.g. `go test -fuzz=Fuzz`. By default it runs until it finds a failing input or you cancel it with Ctrl-C. Add `-fuzztime` to limit it, e.g. `go test -fuzz=Fuzz -fuzztime 30s`. Other options are `-fuzzminimizetime` (default 60sec) and `-parallel` (default `$GOMAXPROCS`). Fuzzing should be run on a platform that supports coverage instrumentation (currently AMD64 and ARM64).
Sources: doc/security/fuzz/index.md:86-100,179-199; doc/tutorial/fuzz.md:304-317,676-699

## go-20
Answer: NOT DOCUMENTED
A search of the documents found no mention of Django or Ruby on Rails, and only passing references to deployment.
Sources: none

## go-21
Answer: NOT DOCUMENTED
A search of the documents found no mention of Terraform or Ansible; the closest is an FAQ remark that cloud infrastructure projects such as Docker and Kubernetes are written in Go.
Sources: doc/faq.md:200-206

## go-22
Answer: NOT DOCUMENTED
A search of the documents found nothing on machine learning or blockchain; the FAQ only mentions large-scale data processing as one area where Google uses Go.
Sources: doc/faq.md:187-198

## go-23
Answer: NOT DOCUMENTED
The GC guide explains what GOGC does, how to set it (the `GOGC` environment variable or `SetGCPercent`) and how to turn it off, and uses 100 in worked examples, but never states that 100 or any other value is the default.
Sources: doc/gc-guide.html:416-493,706-710,1956-2068; doc/go1.19.md:149-171; doc/go1.28.md:86-91

## go-24
Answer: NOT DOCUMENTED
The documents describe `proxy.golang.org` as a public module proxy run by Google and the default first `GOPROXY` entry, but give no count of the modules it serves.
Sources: ref/mod.md:3755-3759,3880-3881,4501-4507; doc/modules/managing-dependencies.md:551