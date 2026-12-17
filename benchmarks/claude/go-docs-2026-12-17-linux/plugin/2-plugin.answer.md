I found answers for 19 of the 24 questions. Five are not in the documents: go-20, go-21, go-22, go-23 and go-24. For go-23, the documents explain GOGC and use 100 as an example value, but I found no statement that 100 is the default.

## go-01
Answer: No. Go has no ternary `?:` operator. Use an if/else statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the if-else form is longer but clearer, and that a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." For example, structure the program so that only one goroutine at a time is responsible for a particular piece of data, and pass work between goroutines over channels. The `sync` and `sync/atomic` packages are fine for simple tasks such as reference counts or small-scale mutual exclusion. Large programs are likely to use both approaches.
Sources: doc/faq.md:1287-1312; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements of a map and zeroes all elements of a slice. The same release added the matching `reflect.Value.Clear` method.
Sources: doc/go1.21.md:38, 46-50; doc/go1.21.md:925-938

## go-04
Answer: No, not since Go 1.22. Each loop iteration now creates new variables, which avoids accidental sharing bugs; before 1.22 the variables were created once and updated each iteration. This applies to files that require Go 1.22 or newer, set by go.mod or a per-file build constraint. Since then, `vet` no longer reports such captures. With the older behaviour, the FAQ's fix was to pass the variable to the closure as an argument.
Sources: doc/go1.22.md:26-33; doc/go1.22.md:133-143; doc/faq.md:1481-1494

## go-05
Answer: Starting with Go 1.25:
- **On Linux:** the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the lower limit.
- **On all operating systems:** the runtime periodically updates GOMAXPROCS when the CPU count or the cgroup limit changes.
- **Kubernetes:** the cgroup limit generally corresponds to the "CPU limit" option. The "CPU requests" option is ignored.
- **Disabling it:** both behaviours turn off if GOMAXPROCS is set manually, through the environment variable or `runtime.GOMAXPROCS`. They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:100-121

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed about 5% better performance and about 2% smaller binaries. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:373-382

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011`; this arrived in Go 1.13. Yes, digits can be grouped with underscores, as in `1_000_000` or `0b_1010_0110`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. A type alias can now be parameterized like a defined type. For now the feature can be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting is due to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. It is set with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and other memory the runtime manages, and it is respected even when `GOGC=off`.
Sources: doc/go1.19.md:149-170

## go-10
Answer: The default `GOTOOLCHAIN` setting is `auto`, which enables automatic toolchain switching. The `<name>+auto` form, such as `go1.21.3+auto`, sets the starting default. The `toolchain` directive in go.mod suggests a minimum toolchain, which may be newer than the strict `go` minimum. If the `toolchain` line is omitted, it is treated as `toolchain go<V>`, where V is the version on the `go` line.
Sources: doc/toolchain.md:40-64; doc/go1.21.md:167-176; doc/toolchain.md:124-147

## go-11
Answer: Yes, since Go 1.21 the `-pgo` flag defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory and uses it if it is there. `-pgo=off` turns PGO off. In Go 1.20 it was a preview and `auto` required a single main package.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268; doc/go1.20.md:152-162

## go-12
Answer: By default an `sql.DB` keeps two idle connections at any moment. You can change this with `DB.SetMaxIdleConns`. By default an idle connection stays in the pool until it is needed again, unless you set `DB.SetConnMaxIdleTime`.
Sources: doc/database/manage-connections.md:45-67

## go-13
Answer: No. Placeholders vary by database system and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:10-25; doc/database/prepared-statements.md:5-12

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks a milestone like an alpha or beta and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:70-78

## go-15
Answer: The lexical section lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. However, the grammar in the same file also lists `tool` and `ignore` directives (ModuleDirective, GoDirective, ToolDirective, IgnoreDirective, RequireDirective, ExcludeDirective, ReplaceDirective, RetractDirective).
Sources: ref/mod.md:397-398; ref/mod.md:471-485

## go-16
Answer: The go command tries each proxy in `GOPROXY` in order until it gets a successful response or a terminal error. A 404 or 410 means the module is not on that proxy. If the proxy URL is followed by a comma, the go command falls back to the next one only after a 404 or 410; any other error is terminal. If it is followed by a pipe, it falls back after any error, including timeouts.
Sources: ref/mod.md:4466-4482

## go-17
Answer: 5 MiB of new memory. The work is 8 + 1 + 1 = 10 MiB, and 50% of that is 5 MiB, using Target heap = Live heap + (Live heap + GC roots) × GOGC/100. Yes, the root set (stacks and globals) counts, but only as of Go 1.18; before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init`, given the module path. The tutorial uses `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz=FuzzTestName`; the `-fuzz` value is a regex that must match a single fuzz test. The tutorial uses `go test -fuzz=Fuzz`.
- Plain `go test` runs the fuzz test only as a unit test on its seed corpus.
- By default, the package's other tests run before fuzzing starts.
- `-fuzztime`, such as `-fuzztime 30s`, limits how long fuzzing runs; otherwise it can run indefinitely.
- Fuzzing should run on a platform with coverage instrumentation (AMD64 or ARM64).
Sources: doc/security/fuzz/index.md:74-93; doc/security/fuzz/index.md:181-189; doc/tutorial/fuzz.md:304-318; doc/tutorial/fuzz.md:695-699

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django or Ruby on Rails, and they contain no service deployment guide for them.
Sources: none (searched with no matching source)

## go-21
Answer: NOT DOCUMENTED. Terraform, Ansible and infrastructure provisioning do not appear in the documents.
Sources: none (searched with no matching source)

## go-22
Answer: NOT DOCUMENTED. The documents do not cover training machine learning models or running blockchain nodes in Go; "blockchain" does not appear in any source.
Sources: none (searched with no matching source)

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC and uses 100 as an example value (for instance, "42 MiB for a GOGC of 100"), but none of the passages I read says what the default is.
Sources: doc/gc-guide.html:extracted-lines:93-107; doc/gc-guide.html:extracted-lines:129-157

## go-24
Answer: NOT DOCUMENTED. The documents define a module proxy as a web server that implements the GOPROXY protocol, but they give no count of the modules the public proxy serves.
Sources: ref/mod.md:4738-4741; doc/modules/developing.md:72-90