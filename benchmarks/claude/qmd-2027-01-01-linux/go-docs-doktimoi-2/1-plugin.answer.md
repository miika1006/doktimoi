## go-01
Answer: No. Go has no ternary (`?:`) operator. Write an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says `?:` was left out because it was often used to build hard-to-read expressions, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Shared values are passed around on channels so that only one goroutine has access to a value at any given time. The guide also warns that this can be taken too far: a reference count may be better done with a mutex around an integer. As a high-level approach, channels make clear, correct programs easier to write.
Sources: doc/faq.md:1306-1310; doc/effective_go.html:extracted-lines:1549-1559

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. The new `reflect.Value.Clear` method matches it.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-937

## go-04
Answer: Not since Go 1.22. Before 1.22, every iteration used the same variable, so all closures shared it and could print something like `c, c, c`. The workarounds were to pass the variable as an argument or to write `v := v`. From Go 1.22, loop variables are created anew for each iteration. For files that require Go 1.22 or newer (through go.mod or a build constraint), `vet` no longer reports these references.
Sources: doc/faq.md:1446-1518; doc/go1.22.md:133-143

## go-05
Answer: Since Go 1.25, on Linux the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the limit; in Kubernetes this generally corresponds to the "CPU limit" option. On all OSes the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes. The Kubernetes "CPU requests" option is ignored. Both behaviours turn off if `GOMAXPROCS` is set through the environment variable or `runtime.GOMAXPROCS`. They can also be turned off explicitly with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:104-121

## go-06
Answer: About 5% faster on benchmarks of a representative set of Go packages and programs, with binaries typically about 2% smaller. In Go 1.17 it was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: The prefix is `0b` or `0B`, for example `0b1011` (since Go 1.13). Yes, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. Go 1.23 only had preview support, behind `GOEXPERIMENT=aliastypeparams`. In Go 1.24 the feature could still be disabled with `GOEXPERIMENT=noaliastypeparams`, but that setting was to be removed in Go 1.25. From Go 1.28, declaring a generic type alias requires language version go 1.24 or later.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:38-41; doc/go1.28.md:110-119

## go-09
Answer: Go 1.19 introduced it. It is set with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit is respected even if `GOGC=off`.
Sources: doc/go1.19.md:147-166; doc/gc-guide.html:extracted-lines:139-139

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which enables toolchain switching. It is set in `$GOROOT/go.env`, and repackaged toolchains may change it. If that file is missing or does not set it, the `go` command assumes `local`. The `toolchain` directive in go.mod suggests a toolchain. It only takes effect when the module is the main module and the default toolchain is older than the suggested one, and its version cannot be lower than the `go` directive's.
Sources: doc/toolchain.md:47-60; doc/toolchain.md:205-212; ref/mod.md:627-634

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`, and the `go` command uses a file named `default.pgo` in the main package's directory if one is there. `-pgo=off` disables PGO, and you can pass a profile path directly with `-pgo=/path`. In Go 1.20 PGO was a preview and was not on by default.
Sources: doc/go1.21.md:178-186; doc/go1.21.md:260-268; doc/pgo.md:61-65

## go-12
Answer: Two. You can change the limit with `DB.SetMaxIdleConns`. By default, an idle connection stays in the pool until it is needed again, and `DB.SetConnMaxIdleTime` can release idle connections later.
Sources: doc/database/manage-connections.md:45-67

## go-13
Answer: No. Placeholders vary by DBMS and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks a milestone like an alpha or beta and carries no stability guarantees. Versions with a pre-release suffix are unstable and have no compatibility requirements; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:74-78; ref/mod.md:130-133

## go-15
Answer: The lexical section lists `module`, `go`, `require`, `replace`, `exclude` and `retract` as the allowed keywords. The grammar (EBNF) also includes `tool` and `ignore` directives, and the reference separately documents `toolchain` and `godebug` directives.
Sources: ref/mod.md:395-401; ref/mod.md:471-485; ref/mod.md:627-659

## go-16
Answer: For each `GOPROXY` entry, the `go` command asks for the module paths that might provide the package. If no modules are found, it tries the next entry, and if no entries are left it reports an error. If modules are found but none contains the package, it reports an error. Fallback depends on the separator: after a comma, it moves to the next URL only on a 404 or 410 response and treats other errors as terminal; after a pipe, it moves on after any error. With the default `https://proxy.golang.org,direct`, it falls back to a direct connection.
Sources: ref/mod.md:303-311; ref/mod.md:4467-4506

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 MiB heap + 1 MiB stacks + 1 MiB globals). The formula is Target heap = Live heap + (Live heap + GC roots) × GOGC/100. Yes, the root set counts, but only as of Go 1.18; before that, only the live heap was counted.
Sources: doc/gc-guide.html:extracted-lines:93-103

## go-18
Answer: `go mod init`, given the module path. The tutorial uses `go mod init example/hello`, which prints `go: creating new go.mod: module example/hello`.
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test -fuzz={FuzzTestName}` (the tutorial uses `go test -fuzz=Fuzz`). By default fuzzing runs until a failing input is found or you cancel it (for example with Ctrl^C). Other options include `-fuzztime` and `-fuzzminimizetime`, and `go clean -fuzzcache` clears the fuzz cache.
Sources: doc/security/fuzz/index.md:95-102; doc/security/fuzz/index.md:179-186; doc/tutorial/fuzz.md:308-310; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. Django, Ruby and Rails appear nowhere in the documents; the only related passage says server projects vary widely in deployment and containerization, and the guidance covers only the Go parts.
Sources: doc/modules/layout.md:253-259

## go-21
Answer: NOT DOCUMENTED. Terraform, Ansible and "provision" appear nowhere in the documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. "Blockchain" appears nowhere in the documents, and no passage covers training machine learning models.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide never states a default value: it says GOGC is set through the `GOGC` environment variable or `debug.SetGCPercent`, that `GOGC=off` disables the GC, and its examples use GOGC 100.
Sources: doc/gc-guide.html:extracted-lines:93-157

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as the public, Google-run module mirror that the `go` command uses by default, but give no count of modules served.
Sources: ref/mod.md:3507-3516; doc/modules/managing-dependencies.md:548-553