## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left `?:` out because they had seen it used too often to build impenetrably complex expressions. The longer `if-else` form is clearer, and a language needs only one conditional control flow construct.
Sources: doc/faq.md:1522-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values around on channels so that only one goroutine has access to a value at any given time, which means data races cannot occur by design. The documents note this can be taken too far: a reference count, for example, may be best done by putting a mutex around an integer variable.
Sources: doc/effective_go.html:2715-2731; doc/faq.md:1298-1309

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map, and on a slice it zeroes all of the elements.
Sources: doc/go1.21.md:38-50

## go-04
Answer: Not since Go 1.22. Before 1.22, a variable declared by a "for" loop was created once and updated by each iteration, so closures shared it (for example, printing `c, c, c` instead of `a, b, c`). The workaround then was to pass the value as an argument or write `v := v`. From Go 1.22, each iteration creates new variables, which removes this sharing bug.
Sources: doc/go1.22.md:28-32; doc/faq.md:1444-1518

## go-05
Answer: From Go 1.25, on Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. On all OSes, the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes. In Kubernetes the cgroup limit generally corresponds to the "CPU limit" option. The "CPU requests" option is ignored. Both behaviours are turned off if `GOMAXPROCS` is set through the environment variable or `runtime.GOMAXPROCS`. They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:96-118

## go-06
Answer: In Go 1.17, benchmarks showed performance improvements of about 5% and binaries about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`). Go 1.18 extended it to arm64, ppc64 and ppc64le, and to amd64 on all operating systems. On 64-bit ARM and PowerPC, typical improvements were 10% or more.
Sources: doc/go1.17.md:371-381; doc/go1.18.md:474-483

## go-07
Answer: The prefix is `0b` or `0B` (for example `0b1011`), added in Go 1.13. Digits can be grouped with underscores, as in `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Go 1.24. Go 1.23 had only preview support, enabled with `GOEXPERIMENT=aliastypeparams`. In 1.24 the feature could still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting was due to be removed in Go 1.25. Starting with Go 1.28, declaring a generic type alias requires language version go 1.24 or later. Before that, an oversight meant the check was against 1.23.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:39-40; doc/go1.28.md:110-119

## go-09
Answer: Go 1.19 introduced it. You set it with the `GOMEMLIMIT` environment variable, or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory managed by the runtime, and it is respected even with `GOGC=off`.
Sources: doc/go1.19.md:151-164

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which enables toolchain switching. Standard toolchains set it in `$GOROOT/go.env`; repackaged toolchains may change it. If that file is missing or sets no default, the go command assumes `local`. The `toolchain` directive in go.mod declares the suggested toolchain. If the line is omitted, it is implied as `toolchain goV`, where V is the version from the `go` line. The `go` line itself declares the minimum required Go version.
Sources: doc/toolchain.md:52-60, 127-146, 204-212

## go-11
Answer: Yes. Since Go 1.21 the `-pgo` flag defaults to `-pgo=auto`. In that mode `go build` looks for a pprof CPU profile named `default.pgo` in the main package's directory and turns PGO on if it finds one. You can pass `-pgo=/path/to/profile` to use another profile, or `-pgo=off` to turn PGO off.
Sources: doc/pgo.md:53-65; doc/go1.21.md:180-186

## go-12
Answer: By default an `sql.DB` keeps two idle connections at any given moment. You can change this with `DB.SetMaxIdleConns`. Raising it can avoid frequent reconnects in programs with significant parallelism.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Parameter placeholders vary depending on the DBMS and driver. For example, the pq driver for Postgres needs a placeholder like `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:9-12; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` signals an alpha or beta milestone and "carries no stability guarantees".
Sources: doc/modules/version-numbers.md:145-158

## go-15
Answer: The two references give different lists:
- The go.mod reference documents ten directives: `module`, `go`, `toolchain`, `godebug`, `require`, `tool`, `replace`, `exclude`, `retract` and `ignore`. ref/mod.md has a section for each of these.
- The "Lexical elements" paragraph in ref/mod.md lists only six allowed keywords: `module`, `go`, `require`, `replace`, `exclude` and `retract`.
- The grammar in ref/mod.md has eight, adding `tool` and `ignore` to those six.
Sources: ref/mod.md:397-398, 477-484, 497-882 (directive headings); doc/modules/gomod-ref.md:68-718 (section headings)

## go-16
Answer: It tries the next entry in the `GOPROXY` list, which is comma-separated. It does this only if no modules were found. If some modules were found but none contains the package, it reports an error. If no entries are left, it also reports an error. After a comma, the go command falls back only on a 404 (Not Found) or 410 (Gone) response. After a pipe (`|`), it falls back on any error.
Sources: ref/mod.md:294-328, 2895-2902

## go-17
Answer: 5 MiB. That is 50% of the 10 MiB of work (live heap plus GC roots), from Target heap = Live heap + (Live heap + GC roots) × GOGC/100. Yes, the root set counts: goroutine stacks and pointers in globals are included, but only as of Go 1.18. Before that, only the live heap was counted.
Sources: doc/gc-guide.html:430-455

## go-18
Answer: `go mod init`, given the module path. In the tutorial this is `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:103-126

## go-19
Answer: Run `go test -fuzz=FuzzTestName`, where the `-fuzz` value is a regex matching a single fuzz test. The tutorial uses `go test -fuzz=Fuzz`. By default, all other tests in the package run first, and fuzzing then continues until a failing input is found or you cancel it. Useful flags:
- `-fuzztime` (for example `-fuzztime 30s`) limits the run; the default is indefinitely.
- `-fuzzminimizetime` defaults to 60s.
- `-parallel` defaults to `$GOMAXPROCS`.

Without `-fuzz`, `go test` runs only the seed corpus, as an ordinary unit test.
Sources: doc/security/fuzz/index.md:72-93, 181-199; doc/tutorial/fuzz.md:304-317

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django or Ruby on Rails at all.
Sources: whole corpus searched for "Django" and "Rails" (no matches)

## go-21
Answer: NOT DOCUMENTED. The documents do not mention Terraform or Ansible.
Sources: whole corpus searched for "Terraform" and "Ansible" (no matches)

## go-22
Answer: NOT DOCUMENTED. The documents do not mention machine learning or blockchain nodes.
Sources: whole corpus searched for "machine learning" and "blockchain" (no matches)

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC with worked examples at 50, 100 and 200 (including "a GOGC value of 100"), but never says which value is the default.
Sources: doc/gc-guide.html:416-466; corpus searched for GOGC

## go-24
Answer: NOT DOCUMENTED. ref/mod.md only names proxy.golang.org as the public module proxy and gives no count of the modules it serves.
Sources: ref/mod.md:3511; corpus searched for proxy.golang.org