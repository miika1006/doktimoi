## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left `?:` out because it was often used to build hard-to-read expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values around on channels so that only one goroutine has access to a value at any given time. Data races then cannot occur, by design.
Sources: doc/effective_go.html:extracted-lines:1555-1557; doc/faq.md:1306

## go-03
Answer: Go 1.21 added the built-in `clear`. On a map it deletes all elements; on a slice it zeroes all elements. Go 1.21 also added the matching `reflect.Value.Clear` method.
Sources: doc/go1.21.md:38, 46-50, 932-937

## go-04
Answer: Not since Go 1.22. In Go 1.22 each loop iteration creates new variables, which avoids accidental sharing bugs. Before that, the variables were created once and updated by each iteration, so all closures shared one variable (for example, printing `c, c, c`). When a file requires Go 1.22 or newer (through go.mod or a build constraint), `vet` no longer reports such captures. Go 1.21 had only a preview of this change (LoopvarExperiment).
Sources: doc/go1.22.md:24-31, 133-143; doc/faq.md:1472-1479; doc/go1.21.md:115-117

## go-05
Answer: This is the Go 1.25 behaviour. On Linux, the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit; in Kubernetes this generally corresponds to the "CPU limit" option. On all operating systems, the runtime also updates `GOMAXPROCS` periodically if the CPU count or cgroup limit changes. The "CPU requests" option is not considered. Both behaviours turn off if `GOMAXPROCS` is set manually (by environment variable or `runtime.GOMAXPROCS`). They can also be disabled with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:104-121

## go-06
Answer: In Go 1.17, benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: The prefix `0b` or `0B` (for example `0b1011`), added in Go 1.13. Yes, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the literal prefix and the first digit.
Sources: doc/go1.13.md:34-44, 51-57

## go-08
Answer: Since Go 1.24, where a type alias may be parameterized like a defined type. In 1.24 the feature can still be disabled with `GOEXPERIMENT=noaliastypeparams`, but the release notes say the `aliastypeparams` setting will be removed for Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. It is set with the `GOMEMLIMIT` environment variable (or the equivalent runtime function). The limit covers the Go heap and all other memory managed by the runtime. It works together with `SetGCPercent`/GOGC. To limit GC thrashing, GC CPU use is capped at 50%.
Sources: doc/go1.19.md:150-181

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which enables automatic toolchain switching. The `toolchain` directive in go.mod (added in Go 1.21) sets a suggested minimum toolchain, which may be newer than the strict `go` minimum. It only has an effect when the module is the main module and the default toolchain is older than the suggested one. A `<name>+auto` form, such as `go1.21.3+auto`, sets a starting default that can still switch to a newer toolchain.
Sources: doc/toolchain.md:47-60; doc/go1.21.md:167-176; ref/mod.md:629-634

## go-11
Answer: Yes, since Go 1.21, when a profile is present. `go build` automatically detects a pprof CPU profile named `default.pgo` in the main package directory of the binary and enables PGO. In Go 1.20 PGO was only a preview and had to be turned on with the `-pgo` flag. The guide recommends committing the profile to the source repository.
Sources: doc/go1.21.md:260-268; doc/pgo.md:55-59; doc/go1.20.md:280-300

## go-12
Answer: By default, `sql.DB` keeps two idle connections at any given moment. You can change this with `DB.SetMaxIdleConns`. By default an idle connection stays in the pool until it is needed again; `DB.SetConnMaxIdleTime` can release idle connections later.
Sources: doc/database/manage-connections.md:45-54, 63-67

## go-13
Answer: No. Parameter placeholders vary by DBMS and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:9-12; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks a pre-release milestone like alpha or beta and carries no stability guarantees. The module reference adds that versions with a pre-release suffix are unstable and not subject to compatibility requirements; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:73-77; ref/mod.md:130-133

## go-15
Answer: The "Lexical elements" section lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. Other parts of the same reference also describe more directives. The go.mod grammar includes `tool` and `ignore`, and there are separate sections for the `toolchain` and `godebug` directives.
Sources: ref/mod.md:397-401, 471-485, 629-634, 654-677

## go-16
Answer: If no modules are found at the first `GOPROXY` entry, the go command tries the next entry in the `GOPROXY` list. If no entries are left, it reports an error. If modules are found but none of them contains the package, it reports an error. If several modules contain the package, it uses the one with the longest path.
Sources: ref/mod.md:303-316

## go-17
Answer: 5 MiB. This is 50% of the 10 MiB of GC work (8 MiB live heap plus 2 MiB of roots), from the formula Target = Live heap + (Live heap + GC roots) × GOGC/100. Yes, the root set (stacks and globals) counts, but only as of Go 1.18; before that GOGC counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:99-103

## go-18
Answer: `go mod init` with the module path, for example `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:50-59

## go-19
Answer: Use `go test -fuzz={FuzzTestName}`; the tutorial uses `go test -fuzz=Fuzz`. Without `-fuzztime` it runs until a failing input is found, otherwise forever, and you can stop it with Ctrl-C. To limit the run, add something like `-fuzztime 30s`.
Sources: doc/security/fuzz/index.md:181-186; doc/tutorial/fuzz.md:304-310, 677-680, 695-699

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django or Ruby on Rails; the search found only unrelated passages, such as the GC guide's advice on using the memory limit when deploying.
Sources: doc/faq.md; doc/gc-guide.html (search returned no relevant passage)

## go-21
Answer: NOT DOCUMENTED. No document mentions Terraform, Ansible or provisioning.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents have nothing on training machine-learning models or running blockchain nodes in Go.
Sources: doc/faq.md; doc/security/threat-model.md (only unrelated hits)

## go-23
Answer: NOT DOCUMENTED. The GC guide explains what GOGC does, gives the heap-target formula, uses examples with GOGC 50, 100 and 200, and says `GOGC=off` disables the GC, but it never states the default value.
Sources: doc/gc-guide.html:extracted-lines:95-111

## go-24
Answer: NOT DOCUMENTED. The documents define a module proxy and show how to make a module available through `proxy.golang.org` (`GOPROXY=proxy.golang.org go list -m ...`), but give no count of modules served.
Sources: ref/mod.md:4736-4739; doc/modules/publishing.md:63-74