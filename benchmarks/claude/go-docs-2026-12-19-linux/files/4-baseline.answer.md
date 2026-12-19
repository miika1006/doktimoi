## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions, and they judged that the longer `if-else` form is clearer. A language needs only one conditional control-flow construct.
Sources: doc/faq.md:1522-1541

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values around on channels so that only one goroutine has access to a value at any given time, which rules out data races by design. You can also structure the program so that only one goroutine at a time is responsible for a particular piece of data. This approach can be taken too far: for things like reference counts or small-scale mutual exclusion, a mutex around a variable may be the better choice.
Sources: doc/effective_go.html:2715-2734; doc/faq.md:1295-1312; doc/tutorial/getting-started.html:285

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map. On a slice it zeroes all the elements.
Sources: doc/go1.21.md:44-50

## go-04
Answer: Not since Go 1.22. Before Go 1.22, a "for" loop's variables were created once and updated on each iteration, so closures shared one variable (for example, goroutines might print `c, c, c`). The fix then was to pass the value as an argument or write `v := v`. Since Go 1.22, each iteration creates new variables, which removes this problem. Go 1.21 offered a preview of the change through the LoopvarExperiment.
Sources: doc/go1.22.md:26-32; doc/faq.md:1444-1518; doc/go1.21.md:115-117

## go-05
Answer: This applies from Go 1.25. On Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes, this limit generally corresponds to the "CPU limit" option. The "CPU requests" option is not considered. On all operating systems, the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes. Both behaviours turn off if you set `GOMAXPROCS` through the environment variable or `runtime.GOMAXPROCS`. You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`. Before Go 1.25, the default was the number of logical CPUs at startup.
Sources: doc/go1.25.md:96-121

## go-06
Answer: In Go 1.17, benchmarks showed about 5% better performance and binaries about 2% smaller. Go 1.17 enabled it for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`). Go 1.18 extended it to arm64, ppc64 and ppc64le, and to amd64 on all operating systems. On 64-bit ARM and PowerPC, the gains were typically 10% or more.
Sources: doc/go1.17.md:370-380; doc/go1.18.md:474-484

## go-07
Answer: Use the prefix `0b` or `0B`, as in `0b1011`. This was added in Go 1.13. Digits can be grouped with underscores, as in `1_000_000` or `0b_1010_0110`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:37-39, 54-57

## go-08
Answer: Since Go 1.24, which fully supports them. Go 1.23 had only preview support. In Go 1.24 you could still turn the feature off with `GOEXPERIMENT=noaliastypeparams`, a setting slated for removal in Go 1.25. The draft Go 1.28 notes say the compiler wrongly accepted language version 1.23 for these aliases. From Go 1.28, declaring a generic type alias requires `go 1.24` or later.
Sources: doc/go1.24.md:19-24; doc/go1.23.md:39; doc/go1.28.md:110-119

## go-09
Answer: Go 1.19 introduced the soft memory limit. You set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages. It is respected even when `GOGC=off`.
Sources: doc/go1.19.md:149-170

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which is set in `$GOROOT/go.env` in standard toolchains. Repackaged toolchains may change it, and if go.env is missing or doesn't set it, the go command assumes `local`. The `toolchain` directive declares a suggested toolchain, which the go command may run if the default toolchain is older. Separately, the `go` directive declares the minimum required Go version. If the `toolchain` line is omitted, it is implied as `toolchain go<V>`, where V comes from the `go` line.
Sources: doc/toolchain.md:52-60, 127-146, 208-212

## go-11
Answer: Yes, effectively. `go build` defaults to `-pgo=auto`, which automatically detects a pprof CPU profile named `default.pgo` in the main package's directory and turns PGO on. `-pgo=off` disables it, and `-pgo=/path/to/profile` uses a different profile file.
Sources: doc/pgo.md:55-65

## go-12
Answer: By default, two idle connections. You can change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Placeholders depend on the database system and driver. For example, the pq driver for Postgres requires `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:9-12; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks an alpha or beta milestone and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:74-77, 145-158

## go-15
Answer: According to the grammar productions and the go.mod reference, the directives are `module`, `go`, `toolchain`, `godebug`, `require`, `tool`, `ignore`, `replace`, `exclude` and `retract`. The documents are inconsistent here. The lexical section lists only six allowed keywords (`module`, `go`, `require`, `replace`, `exclude`, `retract`). The top-level `Directive` rule leaves out `toolchain` and `godebug`, even though each has its own production.
Sources: ref/mod.md:397-398, 475-484, 617-951; doc/modules/gomod-ref.md:68-680

## go-16
Answer: For each `GOPROXY` entry, the go command requests the latest version of every module path that might provide the package, meaning each prefix of the package path. If no modules are found, it tries the next entry in the list, and reports an error if no entries are left. If modules are found but none contains the package, it reports an error. Fallback also depends on the separator: after a comma, it falls back only on a 404 or 410 response; after a pipe, it falls back on any error.
Sources: ref/mod.md:294-311, 2897-2905

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 MiB live heap + 1 MiB stacks + 1 MiB globals). The formula is: target heap = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set counts, but only as of Go 1.18; before that, only the live heap counted.
Sources: doc/gc-guide.html:433-454

## go-18
Answer: `go mod init example/hello`, which prints `go: creating new go.mod: module example/hello`.
Sources: doc/tutorial/getting-started.html:103-127

## go-19
Answer: Run `go test -fuzz=FuzzTestName`, where the `-fuzz` value is a regex that must match a single fuzz test. The tutorial uses `go test -fuzz=Fuzz`. All other tests in the package run first. Fuzzing keeps going until it finds a failing input or you cancel it, and `-fuzztime` (for example `-fuzztime 10s`) limits how long it runs. Without `-fuzz`, `go test` runs only the seed corpus. Run it on a platform with coverage instrumentation (AMD64 or ARM64).
Sources: doc/security/fuzz/index.md:72-100; doc/tutorial/fuzz.md:306-322

## go-20
Answer: NOT DOCUMENTED. The documents don't mention Django, Ruby on Rails, or deploying Go services with them.
Sources: searched all docs (no matches for Django/Rails)

## go-21
Answer: NOT DOCUMENTED. The documents don't mention Terraform, Ansible, or infrastructure provisioning.
Sources: searched all docs (no matches for Terraform/Ansible)

## go-22
Answer: NOT DOCUMENTED. The documents don't cover machine-learning model training or blockchain nodes.
Sources: searched all docs (no matches for machine learning/blockchain/TensorFlow)

## go-23
Answer: NOT DOCUMENTED. The GC guide gives the GOGC formula and works examples at GOGC values of 50, 100 and 200, but never says which value is the default.
Sources: doc/gc-guide.html:416-454, 1960-1990

## go-24
Answer: NOT DOCUMENTED. The documents say the go command uses the Go module mirror (proxy.golang.org) for public modules by default, but they give no count of the modules it serves.
Sources: ref/mod.md:3510-3512