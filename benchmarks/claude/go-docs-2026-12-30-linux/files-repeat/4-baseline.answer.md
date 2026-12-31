## go-01
Answer: No. Go has no ternary (`?:`) operation. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. It was left out because the designers had seen it used to create impenetrably complex expressions.
Sources: doc/faq.md:1522-1541

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values around on channels so that only one goroutine has access to a value at any given time. The docs add that this can be taken too far: a reference count, for instance, may be best done with a mutex around an integer. Large concurrent programs are likely to use both approaches.
Sources: doc/effective_go.html:2708-2730; doc/faq.md:1296-1312

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map. On a slice, it zeroes all elements.
Sources: doc/go1.21.md:38-50

## go-04
Answer: No, not since Go 1.22. Each iteration of a `for` loop now creates new variables, so closures no longer share one. Before Go 1.22 the variable was created once and shared; the workaround was to pass it as an argument to the closure or write `v := v` inside the loop.
Sources: doc/go1.22.md:26-32; doc/go1.22.md:131-143; doc/faq.md:1444-1518

## go-05
Answer: Since Go 1.25, on Linux, the runtime considers the CPU bandwidth limit of the cgroup containing the process. If that limit is lower than the number of logical CPUs available, `GOMAXPROCS` defaults to the lower limit; otherwise it is the logical CPU count.
- **Kubernetes:** the cgroup limit generally corresponds to the "CPU limit" option. The "CPU requests" option is ignored.
- **Updates:** on all OSes, the runtime periodically updates the value if the CPU count or cgroup limit changes.
- **Disabling:** both behaviors are off if `GOMAXPROCS` is set manually (environment variable or `runtime.GOMAXPROCS` call), or with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0` respectively.

Sources: doc/go1.25.md:96-118

## go-06
Answer: About 5% faster in Go 1.17, for a representative set of packages and programs, with binaries typically about 2% smaller. It was enabled there for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).

Later releases extended it:
- **Go 1.18:** amd64 on all operating systems, plus `arm64`, `ppc64` and `ppc64le`. Typical improvements were 10% or more on 64-bit ARM and PowerPC.
- **Go 1.19:** `riscv64`, typically 10% or more.
- **Go 1.22:** `loong64` (no figure given).
- **Go 1.26:** `s390x` (no figure given).

Sources: doc/go1.17.md:373-392; doc/go1.18.md:474-483; doc/go1.19.md:62-67; doc/go1.22.md:881-884; doc/go1.26.md:746-750

## go-07
Answer: The prefix is `0b` or `0B`, e.g. `0b1011`. Yes, digits can be grouped with underscores, e.g. `0b_1010_0110`; an underscore may appear between any two digits or between the prefix and the first digit. Both were added in Go 1.13, and a module's `go.mod` must specify at least language version `1.13` to use them.
Sources: doc/go1.13.md:34-57; doc/go1.13.md:70-73

## go-08
Answer: Since Go 1.24. Go 1.23 had only preview support, via `GOEXPERIMENT=aliastypeparams`. Starting with Go 1.28, declaring a generic type alias strictly requires language version Go 1.24 or later; earlier compilers mistakenly checked for Go 1.23.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:38-41; doc/go1.28.md:112-119

## go-09
Answer: Go 1.19 introduced it, and the `GOMEMLIMIT` environment variable sets it. The equivalent API is `runtime/debug.SetMemoryLimit`. The limit is respected even if `GOGC=off`, but small limits (tens of megabytes or less) are less likely to be respected.
Sources: doc/go1.19.md:150-171; doc/gc-guide.html:640-647

## go-10
Answer: The default is `GOTOOLCHAIN=auto` (shorthand for `local+auto`), which lets the `go` command switch to a newer toolchain when needed. Standard toolchains set this in `$GOROOT/go.env`. Repackaged toolchains may change it, and if that file is missing or sets no default, `local` is assumed.

The `toolchain` directive suggests the toolchain. It only has an effect when the module is the main module and the default toolchain is older than the suggested one. (The `go` directive, by contrast, sets the required minimum Go version.)
Sources: doc/toolchain.md:52-53; doc/toolchain.md:208-222; doc/toolchain.md:134-142; ref/mod.md:627-637; doc/go1.21.md:174-176

## go-11
Answer: Yes, since Go 1.21: `-pgo` defaults to `-pgo=auto`. It takes effect only if a file named `default.pgo` is present in the main package's directory, which is where the `go` command looks. Use `-pgo=<path>` to give another profile or `-pgo=off` to disable PGO. Before Go 1.21 the default was `-pgo=off`.
Sources: doc/pgo.md:55-71; doc/go1.21.md:181-186; doc/go1.21.md:260-265

## go-12
Answer: Two. Change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Parameter placeholders vary depending on the DBMS and driver. For example, the `pq` driver for Postgres accepts a form like `$1` instead of `?`.
Sources: doc/database/sql-injection.md:23-25; doc/database/querying.md:59-62; doc/database/prepared-statements.md:9-12

## go-14
Answer: No. A pre-release version, such as an alpha or beta (e.g. `vx.x.x-beta.2`), carries no stability guarantees. Users must also request it explicitly by version with `go get`, because the `go` command prefers release versions by default.
Sources: doc/modules/version-numbers.md:145-158; doc/modules/release-workflow.md:97-122

## go-15
Answer: The reference documents these directives: `module`, `go`, `toolchain`, `godebug`, `require`, `tool`, `ignore`, `exclude`, `replace` and `retract`.

The docs are inconsistent here. The "Lexical elements" section lists only `module`, `go`, `require`, `replace`, `exclude` and `retract` as allowed keywords, but the same reference has separate sections for `toolchain`, `godebug`, `tool` and `ignore`. (`use` is a `go.work` directive.)
Sources: ref/mod.md:397-398; ref/mod.md:475-485; ref/mod.md:497-950; doc/modules/gomod-ref.md:68-671

## go-16
Answer: It tries the next entry in the `GOPROXY` list, and reports an error if no entries are left.
- **Comma after the proxy URL:** it falls back only after a 404 or 410 response; other errors are terminal.
- **Pipe (`|`) after the proxy URL:** it falls back after any error, including timeouts.
- **Default setting:** with `https://proxy.golang.org,direct`, the next step is connecting directly to the version control system.
- **Exception:** if modules are found but none contains the requested package, an error is reported.

Sources: ref/mod.md:303-326; ref/mod.md:2895-2903; ref/mod.md:3873-3886; ref/mod.md:4464-4482

## go-17
Answer: 5 MiB, i.e. 50% of the 10 MiB total (8 + 1 + 1). Yes, the root set (goroutine stacks and global pointers) counts, but only as of Go 1.18; previously only the live heap counted. Formula: new heap memory = (live heap + GC roots) × GOGC / 100.
Sources: doc/gc-guide.html:433-455; doc/gc-guide.html:1990

## go-18
Answer: `go mod init example/hello`. For real projects, replace `example/hello` with your module path, typically the repository location.
Sources: doc/tutorial/getting-started.html:103-126

## go-19
Answer: Run `go test -fuzz=FuzzTestName`, where the value is a regex matching a single fuzz test (e.g. `go test -fuzz=Fuzz`).
- By default, the package's other tests run first, then fuzzing continues until a failure is found or you press Ctrl-C.
- Add `-fuzztime 30s` to limit the duration.
- Plain `go test` runs the fuzz test only as a unit test against its seed corpus; `go test -run=FuzzReverse` selects one such test.

Sources: doc/security/fuzz/index.md:72-100; doc/security/fuzz/index.md:179-199; doc/tutorial/fuzz.md:301-318; doc/tutorial/fuzz.md:676-699

## go-20
Answer: NOT DOCUMENTED. The documents never mention Django or Ruby on Rails; the closest material is a tutorial on building a RESTful web service with Go and the Gin framework.
Sources: doc/tutorial/web-service-gin.md:7; doc/index.html:40 (whole folder searched for "django" and "rails")

## go-21
Answer: NOT DOCUMENTED. The documents never mention Terraform or Ansible; they only note that cloud infrastructure projects such as Docker and Kubernetes are written in Go.
Sources: doc/faq.md:202-206 (whole folder searched for "terraform" and "ansible")

## go-22
Answer: NOT DOCUMENTED. A search for machine learning, TensorFlow and blockchain found nothing on either topic.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains what GOGC does, how to set it (the `GOGC` environment variable or `SetGCPercent`) and how to turn it off (`GOGC=off`), and uses 100 as an example value, but never states a default.
Sources: doc/gc-guide.html:416-492; doc/gc-guide.html:632-634; doc/go1.19.md:157-163

## go-24
Answer: NOT DOCUMENTED. The documents describe `proxy.golang.org` as a public module proxy operated by Google and used by default, but give no count of the modules it serves.
Sources: ref/mod.md:3873-3886; doc/modules/managing-dependencies.md:550-568