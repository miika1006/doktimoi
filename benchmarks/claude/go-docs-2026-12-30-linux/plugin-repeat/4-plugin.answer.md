## go-01
Answer: No. Go has no ternary operation (`?:`). Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because it was too often used to create impenetrably complex expressions.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values around on channels so that only one goroutine has access to a value at any given time. This can be taken too far: a reference count, for instance, may be best done with a mutex around an integer variable.
Sources: doc/effective_go.html:extracted-lines:1549-1559, doc/faq.md:1297-1306

## go-03
Answer: Go 1.21 added the built-in `clear`. On a map it deletes all elements; on a slice it zeroes all elements.
Sources: doc/go1.21.md:38-51

## go-04
Answer: No, not since Go 1.22. Each iteration now creates new variables, so closures no longer share one. Before Go 1.22 the variable was created once and shared by all iterations; the workaround was to pass it as an argument or write `v := v` inside the loop.
Sources: doc/go1.22.md:26-34, doc/faq.md:1472-1518

## go-05
Answer: Since Go 1.25, on Linux, the runtime considers the CPU bandwidth limit of the cgroup containing the process. If that limit is lower than the number of logical CPUs available, `GOMAXPROCS` defaults to the lower limit.
- **Kubernetes:** the cgroup limit generally corresponds to the "CPU limit" option. The "CPU requests" option is not considered.
- **Updates:** on all OSes, the runtime periodically updates `GOMAXPROCS` if the logical CPU count or the cgroup limit changes.
- **Exceptions:** both behaviors are disabled if `GOMAXPROCS` is set manually (environment variable or `runtime.GOMAXPROCS` call). They can also be disabled with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`, respectively.

Sources: doc/go1.25.md:96-121

## go-06
Answer: Go 1.17 showed improvements of about 5% (and typically about 2% smaller binaries). It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).

Later releases expanded this:
- **Go 1.18:** added 64-bit ARM (`arm64`), 64-bit PowerPC (`ppc64`, `ppc64le`) and `amd64` on all operating systems. Typical improvements were 10% or more on 64-bit ARM and PowerPC.
- **Go 1.19:** added `riscv64`, with typical improvements of 10% or more.

Sources: doc/go1.17.md:371-381, doc/go1.18.md:474-483, doc/go1.19.md:62-67

## go-07
Answer: The prefix is `0b` or `0B`, e.g. `0b1011` (Go 1.13). Yes, digits of any number literal can be grouped with underscores, e.g. `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits or between the literal prefix and the first digit.
Sources: doc/go1.13.md:34-39, doc/go1.13.md:54-57

## go-08
Answer: Since Go 1.24; Go 1.23 had only preview support behind `GOEXPERIMENT=aliastypeparams`. In 1.24 the feature could still be disabled with `GOEXPERIMENT=noaliastypeparams`, a setting slated for removal in Go 1.25. Starting with Go 1.28, declaring a generic type alias requires language version Go 1.24 or later, because the compiler had mistakenly checked for 1.23.
Sources: doc/go1.24.md:20-25, doc/go1.23.md:38-41, doc/go1.28.md:110-119

## go-09
Answer: Go 1.19 introduced it, and the environment variable is `GOMEMLIMIT`. The equivalent API is `runtime/debug.SetMemoryLimit`.
Sources: doc/go1.19.md:147-160, doc/gc-guide.html:extracted-lines:139-139

## go-10
Answer: The default is `GOTOOLCHAIN=auto` (shorthand for `local+auto`), set in `$GOROOT/go.env` of standard toolchains. Repackaged toolchains may change it, and if that file is missing or sets no default, `local` is assumed.

The `toolchain` directive suggests a minimum toolchain. It only has an effect when the module is the main module and the default toolchain is older than the suggested one. The `go` directive, by contrast, sets the strict minimum Go version.
Sources: doc/toolchain.md:47-54, doc/toolchain.md:205-214, doc/toolchain.md:216-226, ref/mod.md:627-634, doc/go1.21.md:155-176

## go-11
Answer: Yes, since Go 1.21, where `-pgo` defaults to `-pgo=auto`. It takes effect only if a file named `default.pgo` is present in the main package's directory, which is where the `go` command looks. Use `-pgo=<path>` to give another profile, or `-pgo=off` to disable PGO. In Go 1.20 it was a preview that had to be enabled with the flag.
Sources: doc/go1.21.md:180-186, doc/go1.21.md:260-267, doc/pgo.md:55-65, doc/go1.20.md:151-162

## go-12
Answer: Two idle connections at any given moment. The limit can be changed with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Parameter placeholders vary depending on the DBMS and driver. For example, the `pq` driver for Postgres requires a placeholder like `$1` instead of `?`.
Sources: doc/database/querying.md:59-62, doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as an alpha or beta (`vx.x.x-beta.2`) carries no stability guarantees, and unstable versions are not subject to compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:73-78, doc/modules/version-numbers.md:146-149, ref/mod.md:130-133

## go-15
Answer: The "Lexical elements" section lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. That list is incomplete, because the same reference also defines the `toolchain`, `godebug`, `tool` (since Go 1.24) and `ignore` directives. Taken together: `module`, `go`, `toolchain`, `godebug`, `require`, `tool`, `ignore`, `exclude`, `replace`, `retract`.
Sources: ref/mod.md:397-398, ref/mod.md:476-485, ref/mod.md:627-650, ref/mod.md:652-677, ref/mod.md:727-729, ref/mod.md:756-782

## go-16
Answer: If no modules are found, the `go` command tries the next entry in the `GOPROXY` list; if no entries are left, it reports an error.
- **Separator:** after a comma, it falls back only on a 404 or 410 response, and other errors are terminal. After a pipe (`|`), it falls back after any error, including timeouts.
- **Default:** `https://proxy.golang.org,direct`, so it then tries a direct connection.
- **Exception:** if modules are found but none contains the requested package, an error is reported.

Sources: ref/mod.md:303-311, ref/mod.md:4467-4481, ref/mod.md:4502-4505

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 + 1 + 1). Yes, the root set (goroutine stacks and global pointers) counts, but only as of Go 1.18; previously only the live heap was counted.
Sources: doc/gc-guide.html:extracted-lines:93-103

## go-18
Answer: `go mod init` followed by the module path; in the tutorial, `go mod init example/hello`.
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test -fuzz=FuzzTestName`, where the value is a regex matching a single fuzz test.
- By default, the package's other tests run before fuzzing begins.
- Fuzzing continues until a failing input is found or you cancel it (Ctrl-C). Use `-fuzztime` to limit it.
- Plain `go test`, without `-fuzz`, only runs the seed corpus as a unit test.

Sources: doc/security/fuzz/index.md:72-93, doc/security/fuzz/index.md:97-100, doc/security/fuzz/index.md:181-199

## go-20
Answer: NOT DOCUMENTED
The words Django, Ruby and Rails do not appear in the indexed documents; the closest material is a tutorial on writing a RESTful service with Go and Gin and brief layout guidance for server projects.
Sources: doc/index.html:extracted-lines:23-25, doc/modules/layout.md:253-259

## go-21
Answer: NOT DOCUMENTED
Terraform and Ansible do not appear in the indexed documents; the FAQ only mentions that cloud infrastructure projects such as Docker and Kubernetes are written in Go.
Sources: doc/faq.md:200-215

## go-22
Answer: NOT DOCUMENTED
The word blockchain does not appear in the indexed documents, and the search found nothing about training machine learning models.
Sources: none

## go-23
Answer: NOT DOCUMENTED
The GC guide explains what GOGC does, how to set it (`GOGC` or `SetGCPercent`) and how to turn it off (`GOGC=off`), and uses 100 as an example value, but no passage I found states the default.
Sources: doc/gc-guide.html:extracted-lines:93-119, doc/gc-guide.html:extracted-lines:157-157, doc/gc-guide.html:extracted-lines:527-565, doc/go1.19.md:147-167

## go-24
Answer: NOT DOCUMENTED
The documents describe proxy.golang.org as a public, Google-run module mirror used by default, but give no count of the modules it serves.
Sources: doc/modules/managing-dependencies.md:548-568, ref/mod.md:3866-3885, ref/mod.md:4502-4509