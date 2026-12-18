Answers to all 24 questions are below. 18 are answered from the documents. go-20, go-21, go-22 and go-24 are not covered at all. go-23 is only partly covered: the guide uses GOGC=100 in examples but never calls it the default. For go-15, the documents disagree with each other, as explained in that answer.

## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." Use goroutines and channels for higher-level coordination, for example so that only one goroutine at a time is responsible for a given piece of data. The `sync` and `sync/atomic` packages are fine for simple tasks such as reference counts or small-scale mutual exclusion. Large programs are likely to use both approaches.
Sources: doc/faq.md:1287-1312; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and sets all elements of a slice to zero. The same release added `reflect.Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:38, 46-50; doc/go1.21.md:925-938

## go-04
Answer: Not since Go 1.22. Each loop iteration now creates new variables, which avoids accidental sharing bugs; before 1.22 the variables were created once and updated on each iteration. For files that require Go 1.22 or newer (through go.mod or a per-file build constraint), `vet` no longer reports loop variables captured by closures. Before 1.22 the workaround was to pass the variable to the closure as an argument.
Sources: doc/go1.22.md:26-32, 133-143; doc/faq.md:1446-1454, 1481-1494, 1515-1518

## go-05
Answer: Starting with Go 1.25, on Linux the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the limit. In Kubernetes this corresponds to the "CPU limit" option; the "CPU requests" option is ignored. On all operating systems the runtime also updates GOMAXPROCS periodically if the CPU count or the cgroup limit changes. Both behaviours are turned off if GOMAXPROCS is set manually (environment variable or `runtime.GOMAXPROCS`). They can also be turned off explicitly with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:100-121

## go-06
Answer: Go 1.17 introduced it. Programs ran about 5% faster, and binaries were typically about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:373-381

## go-07
Answer: Use the prefix `0b` or `0B` (for example `0b1011`), available since Go 1.13. Digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24, which lets a type alias take type parameters like a defined type. In 1.24 the feature could still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting was due to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19. The limit is set with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. It covers the Go heap and all other memory the runtime manages, and it is respected even when `GOGC=off`. Small limits (tens of MB or less) are less likely to be respected.
Sources: doc/go1.19.md:149-170

## go-10
Answer: The default `GOTOOLCHAIN` setting is `auto`, which turns on automatic toolchain switching. The form `<name>+auto` (for example `go1.21.3+auto`) sets the starting default toolchain. The minimum toolchain is expressed by the `go` and `toolchain` lines in go.mod; `GOTOOLCHAIN` can force a specific version and override both. The passage I read doesn't say which of the two lines is the suggestion and which is the requirement.
Sources: doc/toolchain.md:40-64

## go-11
Answer: Yes, since Go 1.21. The `-pgo` build flag defaults to `-pgo=auto`. In that mode the go command looks for a file named `default.pgo` in the main package's directory and uses it if present. `-pgo=off` turns PGO off. In Go 1.20, PGO was a preview and `auto` had to be requested explicitly.
Sources: doc/go1.21.md:180-189, 260-268; doc/go1.20.md:141-163

## go-12
Answer: By default, `sql.DB` keeps two idle connections at any time. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database system and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:5-12; doc/database/sql-injection.md:5-26

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks a milestone like alpha or beta and carries no stability guarantees. Versions with a pre-release suffix count as unstable and are not bound by compatibility requirements; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:70-78; ref/mod.md:130-133

## go-15
Answer: The lexical-elements section lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. However, the go.mod grammar in the same reference also includes `tool` and `ignore` directives (ToolDirective, IgnoreDirective).
Sources: ref/mod.md:397-398; ref/mod.md:471-485

## go-16
Answer: If a proxy answers 404 (Not Found) or 410 (Gone), the go command moves to the next entry in the `GOPROXY` list, as long as the URL is followed by a comma. Any other error stops the lookup. If the URL is followed by a pipe (`|`), it falls back after any error, including timeouts. The default is `https://proxy.golang.org,direct`, so after the proxy it goes directly to the repository.
Sources: ref/mod.md:4466-4482; ref/mod.md:3713-3740; doc/modules/managing-dependencies.md:560-568

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 MiB heap + 1 MiB stacks + 1 MiB globals). The formula is: target = live heap + (live heap + GC roots) × GOGC/100. The root set does count, but only as of Go 1.18; before that only the live heap was counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init` with the module path: `go mod init example.com/greetings`. The `hello` module later in the tutorial uses `go mod init example.com/hello`.
Sources: doc/tutorial/create-module.html:extracted-lines:24-65; doc/tutorial/call-module-code.html:extracted-lines:1-32

## go-19
Answer: Run `go test -fuzz=FuzzTestName`, passing a regex that matches a single fuzz test. By default, all other tests in the package run before fuzzing starts. Fuzzing can run indefinitely if it finds no errors, so you decide how long to run it. Without `-fuzz`, `go test` runs only the seed inputs, as a unit test. Fuzz tests must be in `*_test.go` files.
Sources: doc/security/fuzz/index.md:43, 74-89, 184-189; doc/tutorial/fuzz.md:293-302

## go-20
Answer: NOT DOCUMENTED. Neither Django nor Ruby on Rails appears anywhere in the documents.
Sources: none

## go-21
Answer: NOT DOCUMENTED. Neither Terraform nor Ansible appears anywhere in the documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. "Blockchain" appears nowhere, and no search turned up anything about machine-learning training.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains what GOGC does and uses GOGC=100 in its examples, but never says it is the default.
Sources: doc/gc-guide.html:extracted-lines:93-107, 109-119

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as the default public, Google-run module mirror but give no count of the modules it serves.
Sources: doc/modules/managing-dependencies.md:550-553; ref/mod.md:3507-3516