## go-01
Answer: No. Go has no ternary operator (`?:`). Use an if-else statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the operator was left out because it was often used to write very hard-to-read expressions, and the longer if-else form is clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values around on channels so that only one goroutine has access to a value at any given time. The docs add that this can be taken too far: a reference count, for example, may be best done with a mutex around an integer variable.
Sources: doc/effective_go.html:extracted-lines:1549-1559; doc/faq.md:1297-1306

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. The same release added the matching `reflect.Value.Clear` method.
Sources: doc/go1.21.md:36-50, doc/go1.21.md:932-937

## go-04
Answer: Not since Go 1.22. Before Go 1.22, every iteration used the same loop variable, so closures shared it (for example, printing `c, c, c`). Go 1.22 creates the loop variables anew for each iteration. `vet` no longer reports these captures in files that require Go 1.22 or newer, set by go.mod or by a per-file build constraint. For older code, the fix is to pass the variable as an argument or write `v := v`.
Sources: doc/faq.md:1446-1518; doc/go1.22.md:133-143

## go-05
Answer: On Linux, the runtime looks at the CPU bandwidth limit of the cgroup that contains the process. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. On all operating systems, the runtime also updates `GOMAXPROCS` periodically when the CPU count or the cgroup limit changes. In Kubernetes the cgroup limit usually corresponds to "CPU limit". The "CPU requests" option is not considered. Both behaviours turn off if you set `GOMAXPROCS` yourself, through the environment variable or `runtime.GOMAXPROCS`. You can also turn them off with `GODEBUG` `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:104-121

## go-06
Answer: It made programs about 5% faster and binaries about 2% smaller, measured on a representative set of Go packages and programs. Go 1.17 enabled it for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`). Go 1.19 later added register-based argument passing on `riscv64`, with typical gains of 10% or more.
Sources: doc/go1.17.md:371-381; doc/go1.19.md:64-67

## go-07
Answer: The prefix is `0b` or `0B`, for example `0b1011` (since Go 1.13). Yes, digits can be grouped: any number literal may separate digits with underscores, such as `1_000_000` or `0b_1010_0110`. An underscore may go between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. Go 1.23 had only a preview behind `GOEXPERIMENT=aliastypeparams`. In Go 1.24 the feature could still be turned off with `GOEXPERIMENT=noaliastypeparams`, and that setting was to be removed in Go 1.25. From Go 1.28, declaring a generic type alias requires language version Go 1.24 or later.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:38-41; doc/go1.28.md:108-119

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`.
Sources: doc/go1.19.md:147-166; doc/gc-guide.html:extracted-lines:139-143

## go-10
Answer: The default `GOTOOLCHAIN` setting is `auto`, which is shorthand for `local+auto` and enables toolchain switching. Standard toolchains set this in `$GOROOT/go.env`. If that file is missing or sets no default, the go command assumes `local`. The suggested toolchain goes in the go.mod `toolchain` directive. Its version cannot be lower than the `go` directive's. It only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:47-60, doc/toolchain.md:205-226; ref/mod.md:627-637

## go-11
Answer: Yes, since Go 1.21: `-pgo` defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory and uses it if present. `-pgo=off` turns PGO off, and `-pgo=/path` passes a profile directly; that path then applies to all main packages. Before Go 1.21 the default was `-pgo=off`.
Sources: doc/pgo.md:55-71; doc/go1.21.md:178-187, doc/go1.21.md:260-268

## go-12
Answer: Two idle connections by default. `DB.SetMaxIdleConns` changes the limit.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders vary with the database system and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:23-25; doc/database/querying.md:59-62

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` carries no stability guarantees. Versions with a pre-release suffix are unstable and not subject to compatibility requirements; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:70-79; ref/mod.md:130-133

## go-15
Answer: The lexical-elements section lists `module`, `go`, `require`, `replace`, `exclude` and `retract` as the allowed keywords. The same reference also documents a separate `toolchain` directive.
Sources: ref/mod.md:395-398, ref/mod.md:627-637

## go-16
Answer: For each entry in `GOPROXY`, the go command asks for the latest version of every module path that could provide the package (each prefix of the package path). If no modules are found at that proxy, it tries the next entry, and if no entries are left it reports an error. If modules are found but none contains the package, it reports an error. Which errors allow a fallback depends on the separator. After a comma, it falls back only on a 404 or 410 response. After a pipe, it falls back on any error.
Sources: ref/mod.md:296-330, ref/mod.md:2895-2906

## go-17
Answer: 5 MiB. The work counted is 8 + 1 + 1 = 10 MiB, and at GOGC 50 the GC allows 50% of that before the next cycle. The formula is target heap = live heap + (live heap + GC roots) × GOGC / 100. So yes, the root set counts, but only as of Go 1.18. Before that, GOGC counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:93-103

## go-18
Answer: `go mod init`, given the module path: `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. In the tutorial that is `go test -fuzz=Fuzz`. By default fuzzing runs until it finds a failing input or you stop it, for example with Ctrl^C. `-fuzztime` limits how long it runs, for example `-fuzztime 10s`.
Sources: doc/security/fuzz/index.md:95-102, doc/security/fuzz/index.md:179-186; doc/tutorial/fuzz.md:304-319

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django or Ruby on Rails. The closest material is general advice, such as a note on server projects and a GC-guide recommendation to use a memory limit for container deployments.
Sources: doc/modules/layout.md:253-259; doc/gc-guide.html:extracted-lines:189-205

## go-21
Answer: NOT DOCUMENTED. Terraform, Ansible and infrastructure provisioning do not appear in the documents. The FAQ only says that cloud infrastructure projects such as Docker and Kubernetes are written in Go.
Sources: doc/faq.md:200-215

## go-22
Answer: NOT DOCUMENTED. The documents contain nothing about training machine learning models or running blockchain nodes in Go.
Sources: doc/faq.md; doc/go1.25.md (searched, no relevant passage)

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC (the `GOGC` environment variable or `SetGCPercent`, and `GOGC=off`) and uses 100 in its examples, but it never says that 100 is the default.
Sources: doc/gc-guide.html:extracted-lines:93-111, doc/gc-guide.html:extracted-lines:137, doc/gc-guide.html:extracted-lines:157

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as the default public module mirror run by Google (`GOPROXY=https://proxy.golang.org,direct`), but they give no count of the modules it serves.
Sources: ref/mod.md:3866-3885; doc/modules/managing-dependencies.md:548-568
