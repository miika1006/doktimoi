## go-01
Answer: No. Go has no ternary `?:` operator, because its designers had seen it used too often to create impenetrably complex expressions. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values over channels so that only one goroutine has access to a value at a time. This can be taken too far: for example, a reference count may be best done with a mutex around an integer. Large concurrent programs are likely to use both approaches.
Sources: doc/effective_go.html:extracted-lines:1549-1559, doc/faq.md:1298-1313

## go-03
Answer: Go 1.21 added `clear`. It deletes all elements from a map; on a slice, it zeroes all the elements.
Sources: doc/go1.21.md:36-50

## go-04
Answer: No, not since Go 1.22, which creates a new variable for each iteration. Before 1.22, every closure shared the single loop variable. The workaround was to pass it as an argument or redeclare it with `v := v`.
Sources: doc/faq.md:1444-1518

## go-05
Answer: Since Go 1.25, on Linux, the runtime considers the CPU bandwidth limit of the process's cgroup (in Kubernetes, generally the "CPU limit"). If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the limit. The "CPU requests" option is ignored.
- On all OSes, the runtime also updates the value periodically if the CPU count or cgroup limit changes.
- Both behaviors are disabled if `GOMAXPROCS` is set manually (environment variable or `runtime.GOMAXPROCS` call), or with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0` respectively.
- Before 1.25, the default was the number of logical CPUs at startup.

Sources: doc/go1.25.md:97-122

## go-06
Answer: It depends on the release and platform:
- **Go 1.17:** about 5% faster (and binaries typically about 2% smaller), enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
- **Go 1.18:** extended to `arm64`, `ppc64`, `ppc64le`, and `amd64` on all operating systems. Typical gains were 10% or more on 64-bit ARM and PowerPC.
- **Go 1.19:** extended to `riscv64`, with typical gains of 10% or more.

Sources: doc/go1.17.md:373-381, doc/go1.18.md:474-483, doc/go1.19.md:64-67

## go-07
Answer: The prefix is `0b` or `0B`, e.g. `0b1011` (Go 1.13). Digits can be grouped with underscores, e.g. `0b_1010_0110`. An underscore may appear between any two digits or between the prefix and the first digit.
Sources: doc/go1.13.md:34-39, doc/go1.13.md:54-57

## go-08
Answer: Since Go 1.24. Go 1.23 had only preview support, behind `GOEXPERIMENT=aliastypeparams`. In 1.24 the feature could still be disabled with `GOEXPERIMENT=noaliastypeparams`. Starting with Go 1.28, declaring a generic type alias requires language version Go 1.24 or later (e.g. `go 1.24` in `go.mod`).
Sources: doc/go1.24.md:20-25, doc/go1.23.md:38-41, doc/go1.28.md:112-119

## go-09
Answer: Go 1.19 introduced it, and the `GOMEMLIMIT` environment variable sets it (equivalent to `runtime/debug.SetMemoryLimit`). The limit is respected even with `GOGC=off`, but it is soft: the runtime does not guarantee staying under it.
Sources: doc/go1.19.md:150-171, doc/gc-guide.html:extracted-lines:139, doc/gc-guide.html:extracted-lines:177

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, set in `$GOROOT/go.env` in standard toolchains. Repackaged toolchains may change it, and if that file is missing or sets no default, `local` is assumed. The `toolchain` directive suggests a minimum toolchain. It takes effect only when the module is the main module and the default toolchain is older than the suggested one. The `go` directive, by contrast, sets the strict required minimum.
Sources: doc/toolchain.md:47-53, doc/toolchain.md:205-212, doc/go1.21.md:174-176, ref/mod.md:629-634

## go-11
Answer: Yes, since Go 1.21, where `-pgo` defaults to `-pgo=auto`. It only has an effect if a profile exists: the go command looks for a file named `default.pgo` in the main package's directory. Use `-pgo=<path>` to choose another profile, or `-pgo=off` to disable PGO. In Go 1.20 it was a preview that had to be enabled with the flag.
Sources: doc/go1.21.md:180-186, doc/pgo.md:53-65, doc/go1.20.md:280-289

## go-12
Answer: Two idle connections. Change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Parameter placeholders vary with the DBMS and driver. For example, the pq driver for Postgres requires a placeholder like `$1` instead of `?`.
Sources: doc/database/querying.md:59-62, doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version (alpha or beta) carries no stability guarantees and is not subject to compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:147-150, ref/mod.md:130-133

## go-15
Answer: The documents describe ten: `module`, `go`, `toolchain`, `godebug`, `require`, `tool`, `ignore`, `exclude`, `replace` and `retract`. The reference is inconsistent about this:
- Its "Lexical elements" section lists only `module`, `go`, `require`, `replace`, `exclude` and `retract` as allowed keywords.
- Its grammar adds `tool` and `ignore`.
- Separate sections document `toolchain` and `godebug` as `go.mod` directives.

Sources: ref/mod.md:397-398, ref/mod.md:475-485, ref/mod.md:627-659, ref/mod.md:725-729, ref/mod.md:754-758

## go-16
Answer: It tries the next entry in the `GOPROXY` list, and reports an error if no entries are left.
- After a comma, fallback happens only on a 404 or 410 response; after a pipe (`|`), it happens on any error.
- If modules are found but none contains the package, an error is reported.
- With the default `https://proxy.golang.org,direct`, the fallback is a direct connection to the repository.

Sources: ref/mod.md:303-329, ref/mod.md:2895-2903, ref/mod.md:4501-4505

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 + 1 + 1). Yes, the root set (stacks and globals) counts, but only as of Go 1.18; before that, only the live heap counted. The formula is: new heap memory = (live heap + GC roots) × GOGC / 100. The resulting target is only a target, and the total heap has a 4 MiB minimum.
Sources: doc/gc-guide.html:extracted-lines:97-107, doc/gc-guide.html:extracted-lines:109-127, doc/gc-guide.html:extracted-lines:541

## go-18
Answer: `go mod init` followed by the module path. In the tutorial: `go mod init example/hello`.
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test -fuzz=FuzzTestName`. The value is a regex that must match a single fuzz test.
- By default, the package's other tests run first, and fuzzing continues until a failure is found or you cancel it (Ctrl^C).
- Limit the run with `-fuzztime`, e.g. `-fuzztime 10s`.
- Plain `go test` without `-fuzz` only runs the seed corpus, as a unit test.

Sources: doc/security/fuzz/index.md:74-89, doc/security/fuzz/index.md:97-100, doc/security/fuzz/index.md:181-200, doc/tutorial/fuzz.md:304-316

## go-20
Answer: NOT DOCUMENTED
The documents never mention Django or Ruby on Rails; the related material covers building a web service in Go with Gin and structuring a Go server project.
Sources: doc/tutorial/web-service-gin.md:6-35, doc/modules/layout.md:253-259

## go-21
Answer: NOT DOCUMENTED
The documents never mention Terraform or Ansible; the closest passage only notes that cloud infrastructure projects such as Docker and Kubernetes are written in Go.
Sources: doc/faq.md:202-219

## go-22
Answer: NOT DOCUMENTED
Searches found nothing on training machine learning models, and the word "blockchain" does not appear in the documents.
Sources: none

## go-23
Answer: NOT DOCUMENTED
The GC guide explains what GOGC does and how to set it (the `GOGC` environment variable or `SetGCPercent`), and uses 100 as an example value, but I found no statement of the default.
Sources: doc/gc-guide.html:extracted-lines:93-127, doc/gc-guide.html:extracted-lines:129-157, doc/gc-guide.html:extracted-lines:527-565, doc/go1.19.md:150-171

## go-24
Answer: NOT DOCUMENTED
The documents describe `proxy.golang.org` as a public Google-run module mirror that is used by default, but give no count of the modules it serves.
Sources: doc/modules/managing-dependencies.md:548-568, ref/mod.md:3866-3885, ref/mod.md:4501-4505, doc/go1.13.md:18-30