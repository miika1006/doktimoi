## go-01
Answer: No. Go has no ternary (`?:`) operator. Write an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left it out because they had seen it used too often to build hard-to-read expressions, and a language needs only one conditional control flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Use goroutines and channels so that only one goroutine at a time is responsible for a piece of data. Effective Go adds that this can be taken too far: a reference count, for example, may be best done with a mutex around an integer variable.
Sources: doc/faq.md:1297-1310; doc/effective_go.html:extracted-lines:1557-1559

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map and zeroes all elements of a slice. The same release added `reflect.Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:36-50, 932-937

## go-04
Answer: Not since Go 1.22. Loop variables are now created anew for each iteration, so closures no longer share one variable, and `vet` stops reporting such captures in files that require Go 1.22 or newer. Before 1.22, every iteration used the same variable, so closures could all see its last value (e.g. printing `c, c, c`). The fix then was to pass the variable to the closure as an argument or create a new variable each iteration. Go 1.21 offered a preview of the per-iteration change.
Sources: doc/go1.22.md:133-143; doc/faq.md:1446-1498; doc/go1.21.md:115-119

## go-05
Answer: Since Go 1.25, on Linux the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower value. In Kubernetes this generally corresponds to the "CPU limit" option. The "CPU requests" option is not considered. On all OSes the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes. Both behaviours turn off if `GOMAXPROCS` is set manually (environment variable or `runtime.GOMAXPROCS`). They can also be turned off explicitly with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:104-121

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed about 5% better performance and about 2% smaller binaries. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`). Separately, Go 1.19 brought register-based argument passing to `riscv64`, with typical gains of 10% or more.
Sources: doc/go1.17.md:371-381; doc/go1.19.md:62-67

## go-07
Answer: Use the prefix `0b` or `0B` (e.g. `0b1011`), available since Go 1.13. Yes, digits can be grouped with underscores, e.g. `1_000_000` or `0b_1010_0110`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24, which lets a type alias be parameterized like a defined type. It can still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting was to be removed in Go 1.25. Go 1.23 only had preview support, and only within a package.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:38-41

## go-09
Answer: Go 1.19 introduced it. It is set with the `GOMEMLIMIT` environment variable, or with `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`.
Sources: doc/go1.19.md:147-166; doc/gc-guide.html:extracted-lines:139-143

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which turns on toolchain switching. Standard toolchains set this in `$GOROOT/go.env`. If that file is missing or sets no default, the go command assumes `local`. The `toolchain` directive in go.mod sets a suggested minimum toolchain, which may be newer than the `go` line's minimum. It only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:47-60, 205-214; doc/go1.21.md:167-176; ref/mod.md:627-637

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`, so the go command uses a file named `default.pgo` in the main package's directory if one exists. `-pgo=off` turns PGO off, and `-pgo=/path/to/profile` uses another profile file.
Sources: doc/go1.21.md:180-186, 260-268; doc/pgo.md:55-65

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders vary by database and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` carries no stability guarantees. Versions with a pre-release suffix are unstable and have no compatibility requirements; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:73-78; ref/mod.md:130-133

## go-15
Answer: The go.mod lexical rules list these keywords: `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference also has a section on a `toolchain` directive.
Sources: ref/mod.md:397-398, 627-650

## go-16
Answer: It moves on to the next entry in the `GOPROXY` list. A proxy shows a module is unavailable by answering 404 (Not Found) or 410 (Gone). If no entries are left, the go command reports an error. If modules are found but none contains the package, it also reports an error. The default list is `https://proxy.golang.org,direct`, so it falls back to a direct connection.
Sources: ref/mod.md:303-311, 4467-4473, 3755-3760

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (live heap plus GC roots). The formula is: target heap = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set counts, but only as of Go 1.18; before that GOGC counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:97-103

## go-18
Answer: `go mod init` with the module path. The tutorial runs `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`; the tutorial uses `go test -fuzz=Fuzz`. The default settings suit most uses. By default fuzzing runs until it finds a failing input or you cancel it (e.g. Ctrl^C). More flags are documented in the cmd/go docs.
Sources: doc/security/fuzz/index.md:95-100, 179-188; doc/tutorial/fuzz.md:304-306

## go-20
Answer: NOT DOCUMENTED. The documents never mention Django or Ruby on Rails; the closest material is a tutorial on writing a RESTful web service with Go and the Gin framework.
Sources: doc/tutorial/web-service-gin.md:6-16; doc/faq.md

## go-21
Answer: NOT DOCUMENTED. No document mentions Terraform, Ansible or provisioning.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents cover neither machine-learning training nor blockchain nodes.
Sources: doc/faq.md

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC and works through examples at GOGC 50, 100 and 200, but it never states the default value.
Sources: doc/gc-guide.html:extracted-lines:93-107, 527-541

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as a public module proxy run by Google, but give no count of the modules it serves.
Sources: ref/mod.md:3879-3885, 4736-4739