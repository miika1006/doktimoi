## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if expr { n = trueVal } else { n = falseVal }` statement instead. The designers left it out because it was used too often to create impenetrably complex expressions.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values around on channels, so that only one goroutine has access to a value at any given time. This can be taken too far: reference counts, for instance, may be best done with a mutex around an integer variable.
Sources: doc/effective_go.html:extracted-lines:1549-1559, doc/faq.md:1295-1313

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map. On a slice, it zeroes all the elements.
Sources: doc/go1.21.md:36-50

## go-04
Answer: No, not since Go 1.22, where each iteration creates new variables. Before Go 1.22, the loop variables were created once and shared by all closures. The workaround was to pass the variable as an argument to the closure or redeclare it with `v := v`.
Sources: doc/go1.22.md:26-32, doc/faq.md:1444-1518

## go-05
Answer: Since Go 1.25, on Linux, the runtime considers the CPU bandwidth limit of the cgroup containing the process. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit.
- **Kubernetes:** the cgroup limit generally corresponds to the "CPU limit" option. The "CPU requests" option is ignored.
- **Updates:** on all OSes, the runtime periodically updates the value if the CPU count or cgroup limit changes.
- **Exceptions:** both behaviors are disabled if `GOMAXPROCS` is set manually (environment variable or `runtime.GOMAXPROCS` call). They can also be disabled with GODEBUG `containermaxprocs=0` and `updatemaxprocs=0`, respectively.
- **Before Go 1.25:** the default was the number of logical CPUs available at startup.

Sources: doc/go1.25.md:96-118

## go-06
Answer:
- **Go 1.17:** about 5% faster in representative benchmarks, with binaries typically about 2% smaller. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
- **Go 1.18:** extended to `arm64`, `ppc64`/`ppc64le`, and `amd64` on all operating systems. Typical improvements were 10% or more on 64-bit ARM and PowerPC.
- **Go 1.19:** `riscv64` was added, with typical improvements of 10% or more.

Sources: doc/go1.17.md:371-381, doc/go1.18.md:474-483, doc/go1.19.md:62-67

## go-07
Answer: The prefix is `0b` or `0B`, e.g. `0b1011` (Go 1.13). Digits of any number literal can be grouped with underscores, e.g. `0b_1010_0110`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. Go 1.23 had only preview support, behind `GOEXPERIMENT=aliastypeparams`. In Go 1.24 the feature could still be disabled with `GOEXPERIMENT=noaliastypeparams`. Starting with Go 1.28, declaring a generic type alias requires language version Go 1.24 or later.
Sources: doc/go1.24.md:20-25, doc/go1.23.md:38-41, doc/go1.28.md:112-119

## go-09
Answer: Go 1.19 introduced it, and the `GOMEMLIMIT` environment variable sets it. The equivalent API is `runtime/debug.SetMemoryLimit`.
Sources: doc/go1.19.md:147-163, doc/gc-guide.html:extracted-lines:139-139

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, set in `$GOROOT/go.env` in standard toolchains. Repackaged toolchains may change it, and if that file is missing or sets no default, `local` is assumed.

The `toolchain` directive suggests a minimum toolchain. It only has an effect when the module is the main module and the default toolchain is older than the suggested one. The separate `go` directive sets the strict minimum Go version.
Sources: doc/toolchain.md:52-52, doc/toolchain.md:205-212, doc/go1.21.md:173-176, ref/mod.md:627-634

## go-11
Answer: Yes, since Go 1.21: `-pgo` defaults to `-pgo=auto`. The `go` command looks for a file named `default.pgo` in the main package's directory, and PGO is enabled only if it is present. Use `-pgo=off` to disable it, or `-pgo=<path>` to use another profile. Before Go 1.21 the default was `-pgo=off`.
Sources: doc/pgo.md:55-71, doc/go1.21.md:180-186

## go-12
Answer: Two idle connections by default. Change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Parameter placeholders vary depending on the DBMS and driver. For example, the `pq` driver for Postgres requires `$1` instead of `?`.
Sources: doc/database/querying.md:59-62, doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as an alpha or beta carries no stability guarantees, and versions with a pre-release suffix are not subject to compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: ref/mod.md:130-133, doc/modules/version-numbers.md:74-79, doc/modules/release-workflow.md:99-103

## go-15
Answer: `module`, `go`, `toolchain`, `godebug`, `require`, `tool`, `ignore`, `exclude`, `replace` and `retract`.

The documentation is inconsistent here. The "Lexical elements" section lists only `module`, `go`, `require`, `replace`, `exclude` and `retract`. The grammar adds `tool` and `ignore`, and separate sections define `toolchain` and `godebug` as `go.mod` directives.
Sources: ref/mod.md:397-398, ref/mod.md:475-485, ref/mod.md:627-650, ref/mod.md:652-677, ref/mod.md:725-729, ref/mod.md:754-782

## go-16
Answer: It tries the next entry in the `GOPROXY` list, and reports an error if no entries are left.
- **Comma after the proxy URL:** it falls back only after a 404 or 410 response; all other errors are terminal.
- **Pipe (`|`) after the proxy URL:** it falls back after any error, including timeouts.
- **Exception:** if modules are found but none contains the requested package, an error is reported.
- **Default:** `https://proxy.golang.org,direct`, so it falls back to a direct connection.

Sources: ref/mod.md:303-328, ref/mod.md:4467-4482, ref/mod.md:4501-4505

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB made up of live heap, stacks and globals. Yes, the root set counts, but only as of Go 1.18. Previously only the live heap was counted.
Sources: doc/gc-guide.html:extracted-lines:99-103

## go-18
Answer: `go mod init` followed by the module path. In the tutorial it is `go mod init example/hello`.
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`, e.g. `go test -fuzz=Fuzz`. By default it runs until a failing input is found or you cancel it (Ctrl^C). Add `-fuzztime`, e.g. `-fuzztime 10s`, to limit the time. Other settings include `-fuzzminimizetime` (default 60sec) and `-parallel` (default `$GOMAXPROCS`).
Sources: doc/security/fuzz/index.md:97-100, doc/security/fuzz/index.md:181-199, doc/tutorial/fuzz.md:304-316

## go-20
Answer: NOT DOCUMENTED
The documents never mention Django or Ruby on Rails; the closest content is general guidance on laying out a Go server project.
Sources: doc/modules/layout.md:253-259

## go-21
Answer: NOT DOCUMENTED
The documents never mention Terraform or Ansible; they only note that cloud infrastructure projects such as Docker and Kubernetes are written in Go.
Sources: doc/faq.md:200-207

## go-22
Answer: NOT DOCUMENTED
A search found no instructions for training machine learning models, and the word "blockchain" does not appear in the documents.
Sources: none

## go-23
Answer: NOT DOCUMENTED
The documents explain how GOGC works, how to set it (`GOGC` or `SetGCPercent`) and how to turn it off (`GOGC=off`), and they use 100 as an example value, but I found no passage stating the default.
Sources: doc/gc-guide.html:extracted-lines:93-111, doc/gc-guide.html:extracted-lines:157-157, doc/gc-guide.html:extracted-lines:527-569, doc/go1.19.md:159-163

## go-24
Answer: NOT DOCUMENTED
The documents describe `proxy.golang.org` as a public module mirror operated by Google and the first entry in the default `GOPROXY`, but give no count of the modules it serves.
Sources: ref/mod.md:3866-3885, ref/mod.md:4501-4509, doc/modules/managing-dependencies.md:548-568, doc/go1.13.md:23-30