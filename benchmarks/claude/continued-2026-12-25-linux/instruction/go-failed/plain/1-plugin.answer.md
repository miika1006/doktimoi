## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left `?:` out because they had seen it used too often to build impenetrably complex expressions, and the if-else form is longer but clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." Pass shared values on channels so that only one goroutine has access to a value, or is responsible for a piece of data, at any given time. Effective Go adds that the approach can be taken too far: for example, a reference count may be best done with a mutex around an integer variable.
Sources: doc/faq.md:1297-1310; doc/effective_go.html:extracted-lines:1549-1559

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. The same release added the method `reflect.Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:36-50, 932-937

## go-04
Answer: Not since Go 1.22. Before 1.22, a "for" loop's variables were created once and updated by each iteration, so closures shared one variable. The workaround was to pass the value as an argument or write `v := v`. In Go 1.22, each iteration creates new variables, so the sharing bug is gone. This applies to code that requires Go 1.22 or newer through go.mod or a build constraint, and `vet` no longer reports such captures there. Go 1.21 offered this change only as a preview, the LoopvarExperiment.
Sources: doc/go1.22.md:26-32, 133-143; doc/faq.md:1444-1518; doc/go1.21.md:115-119

## go-05
Answer: On Linux (Go 1.25), the runtime reads the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this generally matches the "CPU limit" option. The "CPU requests" option is ignored. On all OSes the runtime also updates `GOMAXPROCS` periodically when the CPU count or cgroup limit changes. Both behaviors turn off if `GOMAXPROCS` is set manually, either with the environment variable or `runtime.GOMAXPROCS`. They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:94-121

## go-06
Answer: In Go 1.17, benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled on Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`). Go 1.18 extended it to arm64, ppc64 and ppc64le, and to amd64 on all operating systems. On arm64 and PowerPC, typical gains were 10% or more.
Sources: doc/go1.17.md:371-381; doc/go1.18.md:472-483

## go-07
Answer: Use the prefix `0b` or `0B`, as in `0b1011` (Go 1.13). Yes, digits can be grouped with underscores, as in `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24, where a type alias may be parameterized like a defined type. In 1.24 the feature could still be turned off with `GOEXPERIMENT=noaliastypeparams`, a setting due to be removed in Go 1.25. Go 1.23 had only preview support, which did not work across package boundaries. Starting with Go 1.28, declaring a generic alias requires language version go 1.24 or later.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:38-41; doc/go1.28.md:108-119

## go-09
Answer: Go 1.19 introduced it. Set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`. Limits of tens of megabytes or less are less likely to be respected, while limits of hundreds of megabytes or more are production-ready.
Sources: doc/go1.19.md:147-171; doc/gc-guide.html:extracted-lines:139

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, short for `local+auto`, which turns on toolchain switching. Standard toolchains set it in `$GOROOT/go.env`. If that file is missing or sets no value, the go command assumes `local`. The `toolchain` directive in go.mod suggests a minimum toolchain. It only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:47-60, 205-226; doc/go1.21.md:167-176; ref/mod.md:627-637

## go-11
Answer: Yes, since Go 1.21: `-pgo` defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory and uses it if present. `-pgo=off` turns PGO off, and `-pgo=<path>` passes a specific profile. In Go 1.20, PGO was a preview, `auto` had to be requested, and only a single main package was allowed.
Sources: doc/go1.21.md:180-186, 260-268; doc/pgo.md:53-65; doc/go1.20.md:151-163

## go-12
Answer: By default an `sql.DB` keeps two idle connections. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the DBMS and driver. For example, the pq driver for Postgres needs `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` carries no stability guarantees. Versions with a pre-release suffix are unstable and have no compatibility requirements; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:73-78, 146-149; ref/mod.md:130-133

## go-15
Answer: The lexical section of the modules reference lists `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference and the go.mod reference also document a `toolchain` directive.
Sources: ref/mod.md:397-398, 627-637; doc/modules/gomod-ref.md:219-227

## go-16
Answer: It depends on the separator after that proxy's URL in `GOPROXY`:
- **Comma:** the go command tries the next proxy only after a 404 (Not Found) or 410 (Gone) response. Any other error is terminal.
- **Pipe (`|`):** it tries the next source after any error, including timeouts.

The default is `https://proxy.golang.org,direct`. With that setting the go command falls back to a direct connection when the mirror answers 404 or 410.
Sources: ref/mod.md:4467-4482, 3755-3760; doc/go1.15.md:102-111

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 MiB heap plus 1 MiB stacks plus 1 MiB globals). The formula is: target heap = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set counts, but only as of Go 1.18. Before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-103

## go-18
Answer: `go mod init`, given the module path. The tutorial runs `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test` with the `-fuzz` flag: `go test -fuzz=Fuzz` in the tutorial, or `go test -fuzz={FuzzTestName}` in general. By default it runs until a failing input is found or you cancel it. `-fuzztime` limits how long it runs, for example `-fuzztime 10s`. A failing input is written to `testdata/fuzz/<FuzzTest>` and runs on the next `go test` even without `-fuzz`.
Sources: doc/tutorial/fuzz.md:304-343; doc/security/fuzz/index.md:95-102, 179-191

## go-20
Answer: NOT DOCUMENTED. The documents never mention Django or Ruby on Rails; the closest material is a tutorial on writing a RESTful web service in Go with the Gin framework.
Sources: doc/tutorial/web-service-gin.md:6-35; doc/faq.md:1370-1404

## go-21
Answer: NOT DOCUMENTED. The terms Terraform, Ansible and provisioning appear nowhere in the documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents do not cover machine learning or blockchain nodes; the FAQ only says Go is widely used, especially in cloud computing (for example, Docker and Kubernetes).
Sources: doc/faq.md:202-219

## go-23
Answer: NOT DOCUMENTED. No document explicitly calls 100 the default; the GC guide uses GOGC=100 as its baseline example, says GOGC is set with the `GOGC` environment variable or `debug.SetGCPercent`, and says `GOGC=off` turns the GC off.
Sources: doc/gc-guide.html:extracted-lines:93-111, 151-157

## go-24
Answer: NOT DOCUMENTED. No document gives a module count; they only say proxy.golang.org is the Go module mirror run by Google and the default `GOPROXY` target for public modules.
Sources: ref/mod.md:4500-4509, 3507-3513; doc/modules/managing-dependencies.md:548-568
