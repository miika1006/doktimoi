## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1522-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." Use goroutines and channels, and structure the program so that only one goroutine at a time is responsible for a given piece of data. Mutexes and other low-level primitives still suit small jobs such as reference counts or small-scale mutual exclusion. Large programs often use both approaches.
Sources: doc/faq.md:1295-1312; doc/effective_go.html:2725

## go-03
Answer: Go 1.21 added the built-in `clear`. On a map it deletes all elements. On a slice it zeroes all elements.
Sources: doc/go1.21.md:46-50

## go-04
Answer: No, not since Go 1.22. Before that, the variables declared by a "for" loop were created once and updated on each iteration. Since Go 1.22, each iteration creates new variables, which avoids accidental sharing bugs. Go 1.21 had shipped a preview of this change, and vet no longer reports such captures under the new rules.
Sources: doc/go1.22.md:24-32, 131-141; doc/go1.21.md:116

## go-05
Answer: Since Go 1.25 on Linux, the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this limit usually matches the "CPU limit" option. The "CPU requests" option is ignored.
On all OSes, the runtime also updates `GOMAXPROCS` periodically when the CPU count or the cgroup limit changes. Both behaviors turn off if you set `GOMAXPROCS` yourself, either with the environment variable or with `runtime.GOMAXPROCS`. You can also turn them off with `GODEBUG` `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:96-121

## go-06
Answer: Go 1.17 introduced the register-based calling convention. Benchmarks showed about 5% better performance and about 2% smaller binaries. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:373-381

## go-07
Answer: Use the prefix `0b` or `0B`, as in `0b1011`. This arrived in Go 1.13. Yes, digits can be grouped with underscores, as in `0b_1010_0110` or `1_000_000`. An underscore may go between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. Go 1.23 had only preview support. In Go 1.24 the feature could still be turned off with `GOEXPERIMENT=noaliastypeparams`, a setting planned for removal in Go 1.25. The draft Go 1.28 notes say the compiler wrongly checked for language version 1.23. From Go 1.28, declaring a generic type alias needs language version 1.24 or later in `go.mod`.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:39; doc/go1.28.md:110-119

## go-09
Answer: Go 1.19 added the soft memory limit. Set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages. It works together with `GOGC`/`SetGCPercent` and is respected even when `GOGC=off`.
Sources: doc/go1.19.md:149-162; doc/gc-guide.html:643

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. The standard `$GOROOT/go.env` sets it, and `auto` is shorthand for `local+auto`.
The `toolchain` directive names a suggested toolchain, which cannot be older than the `go` version. It only takes effect when the module is the main module and the default toolchain is older than the suggested one. The `go` directive sets the minimum required Go version.
Sources: doc/toolchain.md:22-38, 52-56, 208, 221; ref/mod.md:627-637; doc/modules/gomod-ref.md:221-235

## go-11
Answer: Yes. By default `go build` uses `-pgo=auto`. It looks for a pprof CPU profile named `default.pgo` in the main package's directory and turns on PGO if it finds one. `-pgo=off` turns PGO off, and `-pgo=/path/to/profile` uses a specific profile file, which then applies to all main packages.
Sources: doc/pgo.md:53-67

## go-12
Answer: By default an `sql.DB` keeps two idle connections at any moment. `DB.SetMaxIdleConns` changes the limit, and raising it can avoid frequent reconnects in highly parallel programs.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Placeholders depend on the database system and driver. For example, the `pq` driver for Postgres needs `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/prepared-statements.md:9-12; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release such as `vx.x.x-beta.2` marks a milestone like alpha or beta and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:74-78; ref/mod.md:4773-4776

## go-15
Answer: The grammar lists these directives: `module`, `go`, `tool`, `ignore`, `require`, `exclude`, `replace` and `retract`. The reference also documents `toolchain` and `godebug` directives. The older lexical section lists only six keywords: `module`, `go`, `require`, `replace`, `exclude` and `retract`.
Sources: ref/mod.md:397-398, 475-485, 497-950

## go-16
Answer: It depends on the separator after that proxy in `GOPROXY`. After a comma, the `go` command moves to the next source only on a 404 (Not Found) or 410 (Gone) response. After a pipe (`|`), it moves on after any error, including timeouts. With the default `https://proxy.golang.org,direct`, a 404 or 410 from the proxy makes the command contact the version control system directly. Other errors are terminal when a comma is used.
Sources: ref/mod.md:2888-2903, 3873-3887

## go-17
Answer: 5 MiB. The new-memory term of the target formula is (live heap + GC roots) × GOGC/100 = (8 + 1 + 1) MiB × 50/100. So yes, the root set counts, but only since Go 1.18; before that only the live heap counted.
Sources: doc/gc-guide.html:433-455

## go-18
Answer: `go mod init`, given the module path. In the tutorial that is `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:103-126

## go-19
Answer: Run `go test -fuzz=FuzzTestName`, where the value is a regex that matches a single fuzz test. The tutorial uses `go test -fuzz=Fuzz`. Plain `go test` runs a fuzz test only as a unit test over the seed corpus. With `-fuzz`, all other tests in the package run first by default. `-fuzztime` limits how long fuzzing runs, for example `-fuzztime 30s`; without it, fuzzing may run indefinitely. `-fuzzminimizetime` controls minimization.
Sources: doc/security/fuzz/index.md:72-89, 185-197; doc/tutorial/fuzz.md:304-317, 695-699

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django or Ruby on Rails; the nearest material is a tutorial on writing a web service with Gin.
Sources: search of all docs for "Django" and "Rails"; doc/tutorial/web-service-gin.md (title only)

## go-21
Answer: NOT DOCUMENTED. The documents do not mention Terraform or Ansible.
Sources: search of all docs for "Terraform" and "Ansible"

## go-22
Answer: NOT DOCUMENTED. The documents do not cover machine learning or blockchain nodes.
Sources: search of all docs for "machine learning" and "blockchain"

## go-23
Answer: NOT DOCUMENTED. The GC guide uses GOGC=100 in examples and explains how to set GOGC (environment variable, `SetGCPercent`, `GOGC=off`), but it never says what the default is.
Sources: doc/gc-guide.html:416-493; search of all docs for "GOGC"

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as a public module proxy run by Google and the default first entry in `GOPROXY`, but give no count of modules.
Sources: ref/mod.md:3873-3887