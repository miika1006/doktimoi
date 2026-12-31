## go-01
Answer: No. Go has no ternary (`?:`) operation. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because it was too often used to create impenetrably complex expressions.
Sources: doc/faq.md:1522-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values around on channels, so that only one goroutine has access to a value at any given time. The docs add that this can be taken too far: a reference count, for instance, may be best done with a mutex around an integer.
Sources: doc/effective_go.html:2709-2730; doc/faq.md:1297-1312

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map; on a slice it zeroes all elements.
Sources: doc/go1.21.md:38-50

## go-04
Answer: No, not since Go 1.22, where each iteration of the loop creates new variables. Before Go 1.22 the variables were created once and updated by each iteration, so closures shared them. The workaround there was to pass the variable as an argument or write `v := v` inside the loop. `go vet` drops its loop-variable warning only for files that require Go 1.22 or newer (through go.mod or a per-file build constraint).
Sources: doc/go1.22.md:28-32, 131-143; doc/faq.md:1444-1518

## go-05
Answer: Since Go 1.25, on Linux, the runtime considers the CPU bandwidth limit of the cgroup containing the process. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit; otherwise the default is the number of logical CPUs. In Kubernetes this limit generally corresponds to the "CPU limit" option, and the "CPU requests" option is ignored.
- On all OSes, the runtime also updates the value periodically if the CPU count or cgroup limit changes.
- Both behaviors are disabled if `GOMAXPROCS` is set manually (environment variable or `runtime.GOMAXPROCS` call), or with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0` respectively.

Sources: doc/go1.25.md:96-118

## go-06
Answer: It depends on the release and platform:
- **Go 1.17:** about 5% faster on a representative set of packages and programs, with binaries typically about 2% smaller. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
- **Go 1.18:** extended to 64-bit ARM (`arm64`), 64-bit PowerPC (`ppc64`, `ppc64le`) and `amd64` on all operating systems. Typical improvements were 10% or more on 64-bit ARM and PowerPC.

Sources: doc/go1.17.md:373-392; doc/go1.18.md:474-483

## go-07
Answer: `0b` or `0B`, for example `0b1011` (supported since Go 1.13). Yes, digits of any number literal can be grouped with underscores, for example `0b_1010_0110`. An underscore may appear between any two digits, or between the literal prefix and the first digit.
Sources: doc/go1.13.md:34-39, 54-57

## go-08
Answer: Since Go 1.24. Go 1.23 had only preview support, behind `GOEXPERIMENT=aliastypeparams` and not across package boundaries. In 1.24 the feature could still be disabled with `GOEXPERIMENT=noaliastypeparams`. Starting with Go 1.28, declaring a generic type alias requires language version Go 1.24 or later (for example `go 1.24` in go.mod).
Sources: doc/go1.24.md:20-25; doc/go1.23.md:38-41; doc/go1.28.md:112-119

## go-09
Answer: Go 1.19 introduced it, and the `GOMEMLIMIT` environment variable sets it. The equivalent API is `runtime/debug.SetMemoryLimit`. The limit is respected even if `GOGC=off`; small limits, on the order of tens of megabytes or less, are less likely to be respected.
Sources: doc/go1.19.md:151-171; doc/gc-guide.html:640-647

## go-10
Answer: The default is `GOTOOLCHAIN=auto` (shorthand for `local+auto`), set in `$GOROOT/go.env` in standard toolchains. Repackaged toolchains may change it, and if `go.env` is missing or sets no default, `local` is assumed.

The `toolchain` directive suggests the toolchain (for example `toolchain go1.21.0`). It takes effect only when the module is the main module and the default toolchain is older than the suggested one. The `go` directive, by contrast, declares the mandatory minimum Go version.
Sources: doc/toolchain.md:52-56, 127-146, 208-212, 221; doc/modules/gomod-ref.md:219-246

## go-11
Answer: Yes, since Go 1.21: `-pgo` defaults to `-pgo=auto`, so PGO is enabled whenever a profile is found. The go command looks for a file named `default.pgo` in the main package's directory. Use `-pgo=<path>` for another profile, or `-pgo=off` to disable PGO. Before Go 1.21 the default was `-pgo=off`.
Sources: doc/pgo.md:55-71; doc/go1.21.md:181-186

## go-12
Answer: Two idle connections at any given moment. Change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Parameter placeholders vary depending on the DBMS and driver. For example, the pq driver for Postgres requires a form like `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version (such as an alpha or beta, `vx.x.x-beta.2`) carries no stability guarantees. The pre-release entry says "stability" rather than naming backward compatibility explicitly, but the docs also exempt pre-release versions from the statement that v1 and above are stable for use.
Sources: doc/modules/version-numbers.md:74-78, 145-158, 207-208

## go-15
Answer: The documented directives are `module`, `go`, `toolchain`, `godebug`, `require`, `tool`, `ignore`, `exclude`, `replace` and `retract`. The docs are inconsistent here: the lexical section of the modules reference lists only `module`, `go`, `require`, `replace`, `exclude` and `retract` as allowed keywords, while the same reference and the go.mod file reference define the other four as well.
Sources: ref/mod.md:397-398, 476-485, 617, 632-665, 710, 739, 768, 808, 863, 950; doc/modules/gomod-ref.md:68-678 (directive headings)

## go-16
Answer: It tries the next entry in the `GOPROXY` list; if no entries are left, it reports an error.
- **Comma after the proxy URL:** it falls back only after a 404 (Not Found) or 410 (Gone) response; other errors are terminal.
- **Pipe (`|`) after the proxy URL:** it falls back after any error, including timeouts.
- **Default setting (`https://proxy.golang.org,direct`):** it falls back to connecting directly to the version control system.
- **Exception:** if modules are found but none contains the requested package, it reports an error.

Sources: ref/mod.md:303-328, 2895-2903, 3873-3887, 4464-4506

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB total (8 + 1 + 1). Yes, the root set (goroutine stacks and global pointers) counts, but only as of Go 1.18; previously GOGC counted only the live heap.
Sources: doc/gc-guide.html:430-455

## go-18
Answer: `go mod init` followed by the module path; in the tutorial, `go mod init example/hello`.
Sources: doc/tutorial/getting-started.html:103-126

## go-19
Answer: Run `go test -fuzz=FuzzTestName`, where the value is a regex matching a single fuzz test.
- By default, the package's other tests run first, and fuzzing then continues until a failing input is found or you cancel it (Ctrl^C).
- Limit the duration with `-fuzztime`, for example `-fuzztime 30s`.
- Without `-fuzz`, plain `go test` runs the fuzz test as a unit test on the seed corpus only.

Sources: doc/security/fuzz/index.md:72-100, 181-199; doc/tutorial/fuzz.md:301-317, 695-699

## go-20
Answer: NOT DOCUMENTED
The docs never mention Django or Ruby on Rails; the closest material is a tutorial on building a web service with Go and the Gin framework.
Sources: doc/tutorial/web-service-gin.md:7, 583-584 (plus a text search of the whole documentation folder)

## go-21
Answer: NOT DOCUMENTED
The docs never mention Terraform or Ansible; they only note that cloud infrastructure projects such as Docker and Kubernetes are written in Go.
Sources: doc/faq.md:200-206 (plus a text search of the whole documentation folder)

## go-22
Answer: NOT DOCUMENTED
A search found no mention of machine learning or blockchain anywhere in the docs.
Sources: none

## go-23
Answer: NOT DOCUMENTED
The GC guide explains GOGC's formula, how to set it, and `GOGC=off`, and uses 100 in its examples, but it never states a default value.
Sources: doc/gc-guide.html:416-493, 631-637, 706-710, 1956-2067; doc/go1.19.md:151-164

## go-24
Answer: NOT DOCUMENTED
The docs describe `proxy.golang.org` as a public module proxy operated by Google and the default in `GOPROXY`, but give no count of the modules it serves.
Sources: ref/mod.md:3873-3887, 4500-4506; doc/modules/managing-dependencies.md:551-567; doc/go1.13.md:23-30