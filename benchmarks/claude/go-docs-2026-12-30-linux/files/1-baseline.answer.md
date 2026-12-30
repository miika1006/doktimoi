I've finished searching the docs and checked the passages behind each answer; here are the answers.

## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left it out because it was too often used to create impenetrably complex expressions.
Sources: doc/faq.md:1522-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values around on channels so that only one goroutine has access to a value at a time. The docs add that this can be taken too far: a reference count, for instance, may be best done with a mutex around an integer.
Sources: doc/effective_go.html:2709-2733; doc/faq.md:1300-1312

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map. On a slice, it zeroes all the elements.
Sources: doc/go1.21.md:38-50

## go-04
Answer: No, not since Go 1.22: each iteration creates new variables, so each closure gets its own. Before Go 1.22, all iterations shared one variable, and the workaround was to pass it as an argument or write `v := v`. The `vet` notes tie the new semantics to files that require Go 1.22 or newer, through go.mod or a per-file build constraint.
Sources: doc/go1.22.md:28-32; doc/go1.22.md:131-143; doc/faq.md:1444-1518

## go-05
Answer: Since Go 1.25, on Linux, the runtime considers the CPU bandwidth limit of the process's cgroup (generally the Kubernetes "CPU limit"). If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to it; otherwise the default is the logical CPU count. The Kubernetes "CPU requests" option is ignored.
- **Updates:** on all OSes, the runtime periodically updates the value if the CPU count or cgroup limit changes.
- **Exceptions:** both behaviors are disabled if `GOMAXPROCS` is set manually (environment variable or `runtime.GOMAXPROCS` call), or by the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0` respectively.

Sources: doc/go1.25.md:96-118

## go-06
Answer: About 5% in Go 1.17, on a representative set of packages and programs, with binaries typically about 2% smaller. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).

Later releases extended it:
- **Go 1.18:** `amd64` on all operating systems, plus `arm64`, `ppc64` and `ppc64le`, with typical gains of 10% or more on 64-bit ARM and PowerPC.
- **Go 1.19:** `riscv64`, with typical gains of 10% or more.
- **Go 1.22:** `loong64`.
- **Go 1.26:** `s390x`.

Sources: doc/go1.17.md:373-403; doc/go1.18.md:474-488; doc/go1.19.md:62-67; doc/go1.22.md:884; doc/go1.26.md:750

## go-07
Answer: The prefix is `0b` or `0B`, e.g. `0b1011` (since Go 1.13). Yes, digits of any number literal can be grouped with underscores, e.g. `0b_1010_0110`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Go 1.24. Go 1.23 only had preview support, via `GOEXPERIMENT=aliastypeparams` and only within a package. In Go 1.24 the feature could still be disabled with `GOEXPERIMENT=noaliastypeparams`. Starting with Go 1.28, declaring a generic type alias requires language version Go 1.24 or later, so packages targeting `go 1.23` that declare one are rejected.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:38-41; doc/go1.28.md:112-119

## go-09
Answer: Go 1.19 introduced it, and the environment variable is `GOMEMLIMIT`. The equivalent API is `runtime/debug.SetMemoryLimit`. The limit is respected even with `GOGC=off`. Small limits, on the order of tens of megabytes or less, are less likely to be respected.
Sources: doc/go1.19.md:151-171; doc/gc-guide.html:640-647

## go-10
Answer: The default is `GOTOOLCHAIN=auto` (shorthand for `local+auto`), set in `$GOROOT/go.env` in standard toolchains. Repackaged toolchains may change it, and if that file is missing or sets no default, `local` is assumed.

The `toolchain` directive declares the suggested toolchain, e.g. `toolchain go1.21.0`. It only takes effect when the module is the main module and the default toolchain is older than the suggested one. The mandatory minimum Go version is set by the separate `go` directive.
Sources: doc/toolchain.md:52-62; doc/toolchain.md:127-146; doc/toolchain.md:208-222; ref/mod.md:627-650; doc/modules/gomod-ref.md:219-246

## go-11
Answer: Yes, since Go 1.21 the `-pgo` flag defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory and enables PGO if it is present. Use `-pgo=<path>` to choose another profile or `-pgo=off` to disable PGO. Before Go 1.21 the default was `-pgo=off`.
Sources: doc/pgo.md:55-71; doc/go1.21.md:181-186

## go-12
Answer: Two idle connections at any given moment. Change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Parameter placeholders vary depending on the DBMS and driver. For example, the pq driver for Postgres takes `$1` instead of `?`.
Sources: doc/database/sql-injection.md:23-25; doc/database/querying.md:59-62; doc/database/prepared-statements.md:9-12

## go-14
Answer: No. A pre-release version such as an alpha or beta (`vx.x.x-beta.2`) carries no stability guarantees and is not subject to compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:73-79; doc/modules/version-numbers.md:145-158; ref/mod.md:130-133

## go-15
Answer: The documented directives are `module`, `go`, `toolchain`, `godebug`, `require`, `tool`, `ignore`, `exclude`, `replace` and `retract`.

The docs are inconsistent on this. The "Keywords" sentence in the lexical section lists only `module`, `go`, `require`, `replace`, `exclude` and `retract`. The EBNF grammar adds `tool` and `ignore` but omits `toolchain` and `godebug`. All ten have their own directive sections in both references.
Sources: ref/mod.md:397-398; ref/mod.md:475-485; ref/mod.md:497-882 (directive section headings); doc/modules/gomod-ref.md:68-671 (section headings)

## go-16
Answer: It tries the next entry in the `GOPROXY` list, and reports an error if no entries are left.
- **Comma-separated entries:** it falls back only after a 404 or 410 response.
- **Pipe (`|`) after a URL (since Go 1.15):** it falls back after any error.
- **Default (`https://proxy.golang.org,direct`):** the fallback is a direct connection to the version control repository.
- **Exception:** if modules are found but none contains the requested package, it reports an error rather than moving on.

Sources: ref/mod.md:294-328; ref/mod.md:3726-3740; ref/mod.md:3873-3887; doc/go1.15.md:103-111

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 + 1 + 1). Yes, the root set (goroutine stacks and global pointers) counts, but only as of Go 1.18; previously only the live heap counted. Formula: new heap memory = (live heap + GC roots) × GOGC / 100.
Sources: doc/gc-guide.html:433-455; doc/gc-guide.html:1988-1992

## go-18
Answer: `go mod init example/hello`. In general it is `go mod init` followed by your module path.
Sources: doc/tutorial/getting-started.html:103-127

## go-19
Answer: Run `go test -fuzz=FuzzTestName`, where the value is a regex matching a single fuzz test.
- **Duration:** by default it runs until it finds a failing input or you cancel with Ctrl-C. Limit it with `-fuzztime`, e.g. `go test -fuzz=Fuzz -fuzztime 30s`.
- **Other tests:** the package's other tests run before fuzzing begins, by default.
- **Without `-fuzz`:** plain `go test` runs only the seed corpus, like a unit test.

Sources: doc/security/fuzz/index.md:72-100; doc/security/fuzz/index.md:181-199; doc/tutorial/fuzz.md:304-317; doc/tutorial/fuzz.md:676-699

## go-20
Answer: NOT DOCUMENTED
A search of the whole documentation found no mention of Django or Ruby on Rails; the closest material is a tutorial on building a web service in Go with Gin.
Sources: doc/tutorial/web-service-gin.md (search matches only)

## go-21
Answer: NOT DOCUMENTED
A search of the whole documentation found no mention of Terraform or Ansible; the FAQ only notes that cloud infrastructure projects such as Docker and Kubernetes are written in Go.
Sources: doc/faq.md:200-206

## go-22
Answer: NOT DOCUMENTED
A search of the whole documentation found no mention of machine learning or blockchain, and nothing on training models or running nodes.
Sources: none

## go-23
Answer: NOT DOCUMENTED
The documents explain what GOGC does, how to set it (`GOGC` environment variable or `debug.SetGCPercent`) and how to turn it off (`GOGC=off`), and they use 100 as an example value, but they never state a default.
Sources: doc/gc-guide.html:416-493; doc/gc-guide.html:1956-2000; doc/go1.19.md:151-171; doc/go1.18.md:448-455

## go-24
Answer: NOT DOCUMENTED
The documents describe `proxy.golang.org` as a public module proxy operated by Google and the first entry in the default `GOPROXY`, but give no count of modules served.
Sources: ref/mod.md:3873-3887; ref/mod.md:4500-4512; doc/modules/managing-dependencies.md:551