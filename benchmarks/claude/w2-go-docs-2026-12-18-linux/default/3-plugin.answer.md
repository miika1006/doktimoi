I've finished searching the docs and am writing up the answers now. The docs answer 19 of the 24 questions. Questions go-20 to go-24 are not covered.

## go-01
Answer: No. Go has no ternary operator (`?:`). Use an if-else instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build expressions that are very hard to read. The if-else form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/faq.md:1306; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. The same release added a matching `reflect.Value.Clear` method.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-938

## go-04
Answer: No, not since Go 1.22. Before that, the variables declared by a "for" loop were created once and updated on each iteration, so closures shared them. The old workaround was to pass the variable to the closure as an argument. In Go 1.22 each iteration creates new variables, which avoids accidental sharing. For files that require Go 1.22 or newer (through go.mod or a build constraint), `vet` no longer reports these captures.
Sources: doc/go1.22.md:26-31; doc/go1.22.md:133-143; doc/faq.md:1481-1494; doc/faq.md:1515-1518

## go-05
Answer: Since Go 1.25, on Linux the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. Before 1.25 the default was the number of logical CPUs (`runtime.NumCPU`). On all operating systems, the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes. In Kubernetes, the cgroup limit usually corresponds to the "CPU limit" option. The "CPU requests" option is ignored.
Sources: doc/go1.25.md:100-112

## go-06
Answer: Go 1.17 introduced it. Programs ran about 5% faster, and binaries were typically about 2% smaller. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011`; this arrived in Go 1.13. Yes, digits can be grouped with underscores, as in `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:37-44; doc/go1.13.md:51-57

## go-08
Answer: Since Go 1.24. A type alias may be parameterized like a defined type. For now the feature can be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting will be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. Set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. It is respected even when `GOGC=off`. Small limits (tens of MB or less) are less likely to be respected.
Sources: doc/go1.19.md:147-172

## go-10
Answer: The default `GOTOOLCHAIN` setting is `auto`, which enables automatic toolchain switching. The `toolchain` directive in go.mod declares a suggested toolchain. That toolchain cannot be older than the `go` directive's version. The directive only has an effect when the module is the main module and the default toolchain is older than the suggested one. The `go` line sets the minimum required Go version.
Sources: doc/toolchain.md:47-53; doc/toolchain.md:6-31; ref/mod.md:629-634

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it to build that program with PGO. PGO was a preview in Go 1.20.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268

## go-12
Answer: Two. You can change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the DBMS and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:9-12; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` signals a pre-release milestone and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:73-75; doc/modules/version-numbers.md:146-149; doc/modules/release-workflow.md:99-101

## go-15
Answer: The lexical-elements section lists `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference also documents a separate `toolchain` directive.
Sources: ref/mod.md:397-398; ref/mod.md:629-634

## go-16
Answer: A proxy responds with 404 (Not Found) or 410 (Gone) when it doesn't have the module. What happens next depends on the separator in `GOPROXY`:
- **Comma after the URL:** the go command falls back to the next URL only after a 404 or 410. Any other error is terminal.
- **Pipe after the URL:** it falls back to the next source after any error, including timeouts.

It keeps trying each proxy in order until it gets a successful response or a terminal error.
Sources: ref/mod.md:4462-4482

## go-17
Answer: 5 MiB. The new memory is (8 + 1 + 1 MiB) × 50/100. Yes, the root set counts: the formula is Live heap + (Live heap + GC roots) × GOGC/100. Roots have only been included since Go 1.18; before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. The default settings should work for most cases. `-parallel` sets how many fuzzing processes run at once and defaults to `$GOMAXPROCS`.
Sources: doc/security/fuzz/index.md:181-186; doc/security/fuzz/index.md:198-199

## go-20
Answer: NOT DOCUMENTED. Django and Ruby on Rails don't appear anywhere in the documents.
Sources: none

## go-21
Answer: NOT DOCUMENTED. Terraform and Ansible don't appear anywhere in the documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. Searches found no material on machine-learning training or running a blockchain node.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide gives the GOGC formula and worked examples with GOGC set to 100, 50 and 200, but never states the default value.
Sources: doc/gc-guide.html:extracted-lines:93-107; doc/gc-guide.html:extracted-lines:527-565

## go-24
Answer: NOT DOCUMENTED. The docs say the go command downloads public modules from proxy.golang.org by default (since Go 1.13), but give no count of modules served.
Sources: doc/modules/managing-dependencies.md:550-553; doc/go1.13.md:23-30; ref/mod.md:3491-3522