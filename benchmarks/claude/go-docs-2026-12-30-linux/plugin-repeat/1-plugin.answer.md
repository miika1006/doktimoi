## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. It was left out because it was often used to create impenetrably complex expressions.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values over channels so that only one goroutine has access to the data at a time. This can be taken too far: a mutex around an integer may be best for something like reference counts.
Sources: doc/effective_go.html:extracted-lines:1549-1559, doc/faq.md:1298-1313

## go-03
Answer: Go 1.21 added `clear`. It deletes all elements from a map; for a slice, it zeroes all the elements.
Sources: doc/go1.21.md:36-50

## go-04
Answer: No, not since Go 1.22, which creates a new variable for each iteration. Before 1.22, every closure shared the single loop variable. The workaround was to pass it as an argument or write `v := v` inside the loop.
Sources: doc/faq.md:1444-1518

## go-05
Answer: Since Go 1.25, on Linux, the runtime considers the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this generally corresponds to the "CPU limit" option; the "CPU requests" option is ignored. On all OSes the runtime also updates the value periodically if the CPU count or cgroup limit changes. Both behaviors are disabled automatically if `GOMAXPROCS` is set manually (environment variable or `runtime.GOMAXPROCS` call), or explicitly with GODEBUG `containermaxprocs=0` and `updatemaxprocs=0` respectively. Before 1.25 the default was the number of logical CPUs at startup.
Sources: doc/go1.25.md:94-121

## go-06
Answer:
- Go 1.17: about 5% faster in representative benchmarks (and typically about 2% smaller binaries), enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
- Go 1.18: extended to 64-bit ARM (`arm64`), 64-bit PowerPC (`ppc64`, `ppc64le`) and `amd64` on all operating systems, with typical improvements of 10% or more on 64-bit ARM and PowerPC.
- Go 1.19: added for `riscv64`, with typical improvements of 10% or more.

Sources: doc/go1.17.md:373-381, doc/go1.18.md:474-483, doc/go1.19.md:62-67

## go-07
Answer: `0b` or `0B`, e.g. `0b1011`. Yes, digits of any number literal can be grouped with underscores, e.g. `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits or between the prefix and the first digit. Both were introduced in Go 1.13.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Go 1.24. Go 1.23 had only preview support, behind `GOEXPERIMENT=aliastypeparams`. In 1.24 the feature could still be disabled with `GOEXPERIMENT=noaliastypeparams`, a setting slated for removal in Go 1.25. Starting with Go 1.28, declaring a generic type alias requires language version Go 1.24 or later.
Sources: doc/go1.24.md:20-25, doc/go1.23.md:38-41, doc/go1.28.md:110-119

## go-09
Answer: Go 1.19. The environment variable is `GOMEMLIMIT` (equivalent to `runtime/debug.SetMemoryLimit`).
Sources: doc/go1.19.md:147-160, doc/gc-guide.html:extracted-lines:139-139

## go-10
Answer: The default is `GOTOOLCHAIN=auto` in standard Go toolchains. Repackaged toolchains may change it, and if `$GOROOT/go.env` is missing or sets no default, `local` is assumed. The `toolchain` directive declares a suggested toolchain. It takes effect only when the module is the main module and the default toolchain is older than the suggested one. By contrast, the `go` directive sets the minimum required Go version.
Sources: doc/toolchain.md:52-60, doc/toolchain.md:205-212, ref/mod.md:627-634, ref/mod.md:551-559

## go-11
Answer: Yes, since Go 1.21: `-pgo` defaults to `-pgo=auto`, so PGO is applied when a profile is present. The go command looks for a file named `default.pgo` in the main package's directory. Use `-pgo=off` to disable PGO, or `-pgo=<path>` to use another profile. In Go 1.20 PGO was a preview that had to be enabled with the flag.
Sources: doc/go1.21.md:178-186, doc/go1.21.md:260-267, doc/pgo.md:56-65, doc/go1.20.md:280-289

## go-12
Answer: Two idle connections at any given moment. Change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders vary by DBMS and driver. For example, the `pq` driver for Postgres requires `$1` instead of `?`.
Sources: doc/database/querying.md:59-62, doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release such as an alpha or beta carries no stability guarantees, and versions with a pre-release suffix are not subject to compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:146-149, ref/mod.md:130-133

## go-15
Answer: The "Lexical elements" section lists `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference also documents `toolchain`, `godebug`, `tool` (since Go 1.24) and `ignore` as `go.mod` directives, so that keyword list is incomplete. Together that makes ten: `module`, `go`, `toolchain`, `godebug`, `require`, `tool`, `ignore`, `exclude`, `replace`, `retract`.
Sources: ref/mod.md:397-398, ref/mod.md:476-485, ref/mod.md:627-650, ref/mod.md:652-677, ref/mod.md:725-729, ref/mod.md:754-758, doc/go1.25.md:43-47

## go-16
Answer: It tries the next entry in the `GOPROXY` list, and reports an error if no entries are left. After a comma, fallback happens only on a 404 or 410 response; after a pipe (`|`), it happens on any error. With the default `https://proxy.golang.org,direct`, the next step is a direct connection to the version control system. If a proxy does return modules but none contains the package, an error is reported instead.
Sources: ref/mod.md:303-328, ref/mod.md:2895-2903, ref/mod.md:3755-3759

## go-17
Answer: 5 MiB, which is 50% of (8 + 1 + 1) MiB. Yes, the root set (stacks and globals) counts, but only as of Go 1.18; previously only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:99-103

## go-18
Answer: `go mod init` followed by the module path; in the tutorial, `go mod init example/hello`.
Sources: doc/tutorial/getting-started.html:extracted-lines:50-59

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`, e.g. `go test -fuzz=Fuzz`. By default it runs until a failing input is found or you cancel it (e.g. Ctrl^C). Add `-fuzztime 10s` to limit the time.
Sources: doc/security/fuzz/index.md:179-186, doc/security/fuzz/index.md:97-100, doc/tutorial/fuzz.md:304-317

## go-20
Answer: NOT DOCUMENTED
Django and Ruby on Rails do not appear in the documents; the closest material is a tutorial on building a RESTful web service with Go and Gin.
Sources: doc/tutorial/web-service-gin.md:6-35, doc/modules/layout.md:253-259

## go-21
Answer: NOT DOCUMENTED
Terraform and Ansible do not appear in the documents; the FAQ only mentions that cloud infrastructure projects such as Docker and Kubernetes are written in Go.
Sources: doc/faq.md:202-219

## go-22
Answer: NOT DOCUMENTED
The searches found nothing on training machine learning models, and blockchain does not appear in the documents.
Sources: none

## go-23
Answer: NOT DOCUMENTED
The GC guide explains what GOGC does, how to set it (`GOGC` or `SetGCPercent`) and how to turn it off, and uses 100 as an example value, but no passage I found states the default.
Sources: doc/gc-guide.html:extracted-lines:93-123, doc/gc-guide.html:extracted-lines:527-565, doc/go1.18.md:448-455, doc/go1.19.md:147-167

## go-24
Answer: NOT DOCUMENTED
The documents describe `proxy.golang.org` as a public Google-run module mirror used by default, but I found no figure for how many modules it serves.
Sources: doc/modules/managing-dependencies.md:548-568, ref/mod.md:3866-3887