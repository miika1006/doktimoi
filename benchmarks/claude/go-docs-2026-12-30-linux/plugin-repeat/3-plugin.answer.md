## go-01
Answer: No. Go has no ternary (`?:`) operation. Use an `if`/`else` statement instead, e.g. `if expr { n = trueVal } else { n = falseVal }`. The designers left it out because it was too often used to create impenetrably complex expressions; `if-else` is longer but clearer.
Sources: doc/faq.md:1520-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values around on channels, so that only one goroutine is responsible for (has access to) a piece of data at a time. This can be taken too far: for simple cases such as reference counts, a mutex (`sync`) or `sync/atomic` may be best.
Sources: doc/effective_go.html:extracted-lines:1549-1559, doc/faq.md:1290-1312

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map; on a slice it zeroes all the elements.
Sources: doc/go1.21.md:36-50

## go-04
Answer: No, not since Go 1.22: each iteration creates new variables, so closures no longer share one. Before Go 1.22 there was one variable per loop, shared by all closures. The workaround was to pass it as an argument or write `v := v` inside the loop. `go vet` applies the new semantics to files that require Go 1.22 or newer (through the go.mod file or a per-file build constraint).
Sources: doc/go1.22.md:25-32, doc/faq.md:1444-1518, doc/go1.22.md:133-143

## go-05
Answer: Since Go 1.25, on Linux, the runtime considers the CPU bandwidth limit of the cgroup containing the process. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this generally corresponds to the "CPU limit" option; the "CPU requests" option is ignored.
- On all OSes, the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes.
- Both behaviors are disabled if `GOMAXPROCS` is set manually (environment variable or `runtime.GOMAXPROCS` call), or by the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0` respectively.
- Before 1.25, the default was the number of logical CPUs at startup.

Sources: doc/go1.25.md:94-121

## go-06
Answer: In Go 1.17, benchmarks showed improvements of about 5% (and about 2% smaller binaries, typically). It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Later expansions:
- Go 1.18 added `arm64`, `ppc64`/`ppc64le`, and `amd64` on all operating systems, with typical improvements of 10% or more on 64-bit ARM and PowerPC.
- Go 1.19 added `riscv64`, also typically 10% or more.

Sources: doc/go1.17.md:373-381, doc/go1.18.md:474-483, doc/go1.19.md:64-67

## go-07
Answer: The prefix is `0b` or `0B`, e.g. `0b1011` (Go 1.13). Yes, the digits of any number literal can be grouped with underscores, e.g. `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the literal prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24 (Go 1.23 had only preview support, via `GOEXPERIMENT=aliastypeparams`). In 1.24 the feature could still be disabled with `GOEXPERIMENT=noaliastypeparams`, a setting to be removed for Go 1.25. Starting with Go 1.28, declaring a generic type alias requires language version Go 1.24 or later.
Sources: doc/go1.24.md:20-25, doc/go1.23.md:38-41, doc/go1.28.md:110-119

## go-09
Answer: Go 1.19 introduced it, and the `GOMEMLIMIT` environment variable sets it (equivalent to `runtime/debug.SetMemoryLimit`). The limit is respected even with `GOGC=off`. Small limits, of tens of megabytes or less, are less likely to be respected.
Sources: doc/go1.19.md:147-172, doc/gc-guide.html:extracted-lines:139-139

## go-10
Answer: The default is `GOTOOLCHAIN=auto` (shorthand for `local+auto`), set in `$GOROOT/go.env` in standard toolchains. Repackaged toolchains may change it, and if that file is missing or sets no default, `local` is assumed. The `toolchain` directive (e.g. `toolchain go1.21.0`) suggests the minimum toolchain. It only has an effect when the module is the main module and the default toolchain is older than the suggested one, and it cannot be lower than the `go` directive's version.
Sources: doc/toolchain.md:52-52, doc/toolchain.md:205-212, doc/toolchain.md:216-226, doc/go1.21.md:174-176, ref/mod.md:627-650

## go-11
Answer: Yes, since Go 1.21 `-pgo` defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory and enables PGO only if it is present. Use `-pgo=off` to disable PGO, or `-pgo=<path>` to use another profile. In Go 1.20 PGO was a preview that had to be enabled with the `-pgo` flag.
Sources: doc/go1.21.md:180-186, doc/pgo.md:55-65, doc/go1.20.md:151-162, doc/go1.20.md:280-290

## go-12
Answer: Two idle connections at any given moment. Change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Parameter placeholders vary depending on the DBMS and driver. For example, the `pq` driver for Postgres requires `$1` instead of `?`.
Sources: doc/database/querying.md:59-62, doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version (alpha or beta, e.g. `vx.x.x-beta.2`) carries no stability guarantees. Versions with a pre-release suffix are considered unstable and are not subject to compatibility requirements; e.g. `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:73-79, doc/modules/version-numbers.md:146-149, ref/mod.md:130-133

## go-15
Answer: The reference's list of allowed keywords is `module`, `go`, `require`, `replace`, `exclude` and `retract`. That list is incomplete: the same reference also documents the go.mod directives `toolchain`, `godebug`, `tool` (since Go 1.24) and `ignore`.
Sources: ref/mod.md:397-398, ref/mod.md:471-486, ref/mod.md:627-650, ref/mod.md:652-677, ref/mod.md:725-729, ref/mod.md:754-758

## go-16
Answer: It tries the next entry in the `GOPROXY` list; if no entries are left, it reports an error.
- If the proxy URL is followed by a comma, fallback happens only after a 404 or 410 response; other errors are terminal.
- If it is followed by a pipe (`|`), fallback happens after any error, including timeouts.
- With the default `https://proxy.golang.org,direct`, it falls back to a direct connection to the repository.
- If modules are found but none contains the package, an error is reported.

Sources: ref/mod.md:303-311, ref/mod.md:2895-2903, ref/mod.md:4467-4509

## go-17
Answer: 5 MiB, i.e. 50% of the 10 MiB of work (8 + 1 + 1). Yes, the root set (goroutine stacks and global pointers) counts, but only as of Go 1.18; previously only the live heap was counted. Formula: new heap memory = (live heap + GC roots) × GOGC / 100.
Sources: doc/gc-guide.html:extracted-lines:93-103, doc/gc-guide.html:extracted-lines:541-541

## go-18
Answer: `go mod init` followed by the module path; in the tutorial, `go mod init example/hello`.
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test -fuzz=FuzzTestName`. The value is a regex that must match a single fuzz test.
- By default, the package's other tests run first, and fuzzing then continues until a failure is found or you press Ctrl-C.
- Limit the time with `-fuzztime`, e.g. `go test -fuzz=Fuzz -fuzztime 30s`.
- Plain `go test` without `-fuzz` only runs the seed corpus, as a unit test.
- Fuzzing should be run on a platform with coverage instrumentation (currently AMD64 and ARM64).

Sources: doc/security/fuzz/index.md:72-93, doc/security/fuzz/index.md:95-100, doc/security/fuzz/index.md:179-200, doc/tutorial/fuzz.md:304-316, doc/tutorial/fuzz.md:676-696

## go-20
Answer: NOT DOCUMENTED
The documents never mention Django or Ruby on Rails; the nearest material is a tutorial on building a RESTful web service with Go and Gin, and layout advice for server projects.
Sources: doc/tutorial/web-service-gin.md:6-35, doc/modules/layout.md:253-259

## go-21
Answer: NOT DOCUMENTED
The documents never mention Terraform or Ansible; they only note that cloud infrastructure projects such as Docker and Kubernetes are written in Go.
Sources: doc/faq.md:200-219

## go-22
Answer: NOT DOCUMENTED
Searches for machine learning, model training and blockchain nodes found nothing on these topics; "blockchain" does not appear in the documents at all.
Sources: none

## go-23
Answer: NOT DOCUMENTED
The GC guide explains that GOGC is set through the `GOGC` environment variable or `SetGCPercent`, and uses 100 as an example value, but I found no statement of what the default is.
Sources: doc/gc-guide.html:extracted-lines:93-111, doc/gc-guide.html:extracted-lines:137-137, doc/gc-guide.html:extracted-lines:157-157, doc/go1.19.md:155-172

## go-24
Answer: NOT DOCUMENTED
The documents describe proxy.golang.org as a public Google-run module mirror used by default, but give no number of modules served.
Sources: doc/modules/managing-dependencies.md:548-568, ref/mod.md:3879-3885, ref/mod.md:4467-4509