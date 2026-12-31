## go-01
Answer: No. Go has no ternary `?:` operator. Write an `if expr { n = trueVal } else { n = falseVal }` statement instead. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions, and the if-else form is clearer even though it is longer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." One way to do this is to arrange the program so that only one goroutine at a time is responsible for a given piece of data, and to coordinate through goroutines and channels. Effective Go adds that the approach can be taken too far. For example, a reference count may be best done with a mutex around an integer variable. As a high-level approach, though, using channels to control access makes clear, correct programs easier to write.
Sources: doc/faq.md:1297-1310; doc/effective_go.html:extracted-lines:1557-1559

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. The same release added the matching `reflect` method `Value.Clear`.
Sources: doc/go1.21.md:36-50, doc/go1.21.md:932-937

## go-04
Answer: Not since Go 1.22. Before 1.22, a "for" loop created its variables once and updated them on each iteration, so closures shared one variable. The workarounds were to pass the variable as an argument or to write `v := v`. From Go 1.22, each iteration creates new variables, and `vet` no longer reports this capture in files that require Go 1.22 or newer (set by go.mod or a per-file build constraint). Go 1.21 offered this change only as a preview (LoopvarExperiment).
Sources: doc/go1.22.md:26-32, doc/go1.22.md:133-143; doc/faq.md:1444-1518; doc/go1.21.md:115-119

## go-05
Answer: On Linux, the runtime looks at the CPU bandwidth limit of the cgroup that contains the process. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the lower limit. On all OSes, the runtime also updates GOMAXPROCS periodically when the CPU count or the cgroup limit changes. In Kubernetes, the cgroup limit usually corresponds to the "CPU limit" option. The "CPU requests" option is not considered. Both behaviours turn off if GOMAXPROCS is set manually, through the environment variable or `runtime.GOMAXPROCS`. They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:94-121

## go-06
Answer: In Go 1.17, benchmarks showed performance improvements of about 5% and binaries about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`). Go 1.18 extended it to arm64, ppc64 and ppc64le, and to amd64 on all operating systems. On 64-bit ARM and PowerPC, typical improvements were 10% or more.
Sources: doc/go1.17.md:371-383; doc/go1.18.md:472-483

## go-07
Answer: Use the prefix `0b` or `0B`, as in `0b1011`. Since Go 1.13, digits can be grouped with underscores, as in `0b_1010_0110` or `1_000_000`. An underscore may go between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. In 1.24 the feature could still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting was due to be removed in Go 1.25. Go 1.23 had only preview support, enabled with `GOEXPERIMENT=aliastypeparams` and limited to use within a package.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:38-41

## go-09
Answer: Go 1.19 introduced it. The `GOMEMLIMIT` environment variable sets it, as does `runtime/debug.SetMemoryLimit`. The limit works together with GOGC and is respected even when `GOGC=off`.
Sources: doc/go1.19.md:147-166; doc/gc-guide.html:extracted-lines:139

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which enables toolchain switching. Standard toolchains set this in `$GOROOT/go.env`. If that file is missing or sets nothing, `local` is assumed. The `toolchain` directive suggests a minimum toolchain, which may be newer than the `go` line. It only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:47-60, doc/toolchain.md:205-214; doc/go1.21.md:167-176; ref/mod.md:627-637

## go-11
Answer: Yes, since Go 1.21 the `-pgo` flag defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory and uses it if present. `-pgo=off` disables PGO, and `-pgo=<path>` names a profile directly. In Go 1.20, PGO was a preview that had to be requested explicitly.
Sources: doc/go1.21.md:180-187, doc/go1.21.md:260-268; doc/pgo.md:61-65; doc/go1.20.md:151-163

## go-12
Answer: By default, `sql.DB` keeps two idle connections at any given moment. `DB.SetMaxIdleConns` changes this limit.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Placeholders vary with the database system and driver. For example, the pq driver for Postgres requires `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks a pre-release milestone and carries no stability guarantees. Versions with a pre-release suffix are unstable and not subject to compatibility requirements, so `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:70-79, doc/modules/version-numbers.md:146-149; ref/mod.md:130-133

## go-15
Answer: The lexical-elements section lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference also documents a separate `toolchain` directive, so that list is not complete.
Sources: ref/mod.md:395-401, ref/mod.md:627-637

## go-16
Answer: It depends on the separator after that proxy's URL in `GOPROXY`. After a comma, the go command tries the next proxy only if it gets a 404 (Not Found) or 410 (Gone) response, and treats other errors as terminal. After a pipe, it moves to the next source after any error, including timeouts. The default `GOPROXY` is `https://proxy.golang.org,direct`.
Sources: ref/mod.md:4467-4481; doc/go1.15.md:102-111; doc/modules/managing-dependencies.md:574-589

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 + 1 + 1). The formula is target heap = live heap + (live heap + GC roots) × GOGC/100. So yes, the root set (stacks and globals) counts, but only as of Go 1.18. Before that, only the live heap was counted.
Sources: doc/gc-guide.html:extracted-lines:93-103

## go-18
Answer: `go mod init`, given the module path. The tutorial runs `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test` with the `-fuzz` flag set to the fuzz target, for example `go test -fuzz=Fuzz`. You can limit fuzzing time with `-fuzztime`, such as `-fuzztime 10s`. If an input fails, it is written to the seed corpus under testdata/fuzz/<FuzzName>. Plain `go test` (without `-fuzz`) runs that file next time.
Sources: doc/tutorial/fuzz.md:304-343

## go-20
Answer: NOT DOCUMENTED. Neither Django nor Ruby on Rails appears in the docs. The module layout guide only says that server projects vary widely in structure, including deployments and containerization.
Sources: doc/modules/layout.md:253-259; doc/faq.md:1370-1404

## go-21
Answer: NOT DOCUMENTED. Terraform, Ansible and provisioning do not appear anywhere in the indexed docs.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The docs say nothing about training machine learning models or running blockchain nodes in Go.
Sources: ref/mod.md:3780-3825; doc/security/threat-model.md:1-5

## go-23
Answer: NOT DOCUMENTED. The GC guide explains what GOGC does and works through examples at 50, 100 and 200 (for example "42 MiB for a GOGC of 100"), but never says which value is the default.
Sources: doc/gc-guide.html:extracted-lines:93-107, doc/gc-guide.html:extracted-lines:157

## go-24
Answer: NOT DOCUMENTED. The docs describe proxy.golang.org as the default public Google-run module mirror and explain how proxies work, but give no count of modules served.
Sources: doc/modules/managing-dependencies.md:548-558; ref/mod.md:3077-3110