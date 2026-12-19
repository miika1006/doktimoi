I've collected the evidence for all 24 questions. Here are the answers.

## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." In other words, pass data between goroutines over channels rather than sharing variables.
Sources: doc/faq.md:1306; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map and zeroes all elements of a slice. The same release added the matching `reflect.Value.Clear` method.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-938

## go-04
Answer: Not since Go 1.22. Before that, the variables declared by a `for` loop were created once and updated on each iteration. From Go 1.22, each iteration creates new variables, which avoids accidental sharing. This applies to code that requires Go 1.22 or newer through its go.mod file or a per-file build constraint. In that code, `vet` no longer reports closures that capture loop variables. For older code, the FAQ's fix is to pass the variable to the closure as an argument.
Sources: doc/go1.22.md:26-34; doc/go1.22.md:129-143; doc/faq.md:1481-1494

## go-05
Answer: This changed in Go 1.25. On Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the limit. In Kubernetes this limit usually corresponds to the "CPU limit" option. The "CPU requests" option is ignored. On all operating systems, the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes. Before 1.25, the default was the number of logical CPUs at startup (`runtime.NumCPU`).
Sources: doc/go1.25.md:100-121

## go-06
Answer: In Go 1.17, benchmarks showed about a 5% performance improvement and about a 2% smaller binary size. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`). Adapter functions can add a very small overhead when assembly is called indirectly through a `func` value, or when Go functions are called from assembly.
Sources: doc/go1.17.md:373-403

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011`. Yes, digits can be grouped (since Go 1.13): any number literal may use underscores, as in `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:37-44; doc/go1.13.md:51-57

## go-08
Answer: Since Go 1.24. A type alias may now be parameterized like a defined type. For now the feature can be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting will be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`. Small limits (tens of MB or less) are less likely to be respected. Limits of hundreds of MB or more are stable.
Sources: doc/go1.19.md:149-170; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` setting is `auto`, which turns on automatic toolchain switching. The `<name>+auto` form, for example `go1.21.3+auto`, sets the starting default. The `toolchain` directive in go.mod (or go.work) declares a suggested toolchain. It cannot be lower than the `go` version and takes precedence over the `go` line when choosing a toolchain. It only has an effect in the main module, when the default toolchain is older than the suggested one. The `go` line itself sets the minimum required Go version.
Sources: doc/toolchain.md:20-60; ref/mod.md:629-634

## go-11
Answer: Yes, since Go 1.21. The `-pgo` build flag defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the `go` command uses it for profile-guided optimization. Most programs gain 2–7%. In Go 1.20, PGO was only a preview.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268

## go-12
Answer: Two. By default, an `sql.DB` keeps two idle connections at any given moment. You can change the limit with `DB.SetMaxIdleConns`, and use `DB.SetConnMaxIdleTime` to release extra idle connections later.
Sources: doc/database/manage-connections.md:45-54; doc/database/manage-connections.md:63-67

## go-13
Answer: No. Parameter placeholders depend on the database system and driver. For example, the pq driver for Postgres needs `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:5-12

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks a pre-release milestone (alpha or beta) and carries no stability guarantees. Only a major release such as v1.x.x guarantees backward compatibility and stability.
Sources: doc/modules/version-numbers.md:70-78

## go-15
Answer: The lexical rules list the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference also documents a separate `toolchain` directive.
Sources: ref/mod.md:397-398; ref/mod.md:339-353; ref/mod.md:629-634

## go-16
Answer: It contacts each proxy in the `GOPROXY` list in order until it gets a successful response or a terminal error. A 404 (Not Found) or 410 (Gone) means the module isn't on that proxy. If the proxy URL is followed by a comma, the go command moves to the next entry only after a 404 or 410, and treats any other error as terminal. If it is followed by a pipe (`|`), it moves on after any error, including timeouts. The default `https://proxy.golang.org,direct` does not fall back to `direct` on other errors.
Sources: ref/mod.md:4464-4482; doc/go1.15.md:102-111; ref/mod.md:3713-3740

## go-17
Answer: 5 MiB. The formula is target heap = live heap + (live heap + GC roots) × GOGC/100. Here that is (8+1+1) × 50% = 5 MiB of new memory. Yes, the root set (stacks and globals) counts, but only as of Go 1.18. Before that, only the live heap was counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init`. The tutorial uses `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello". The argument is the module path.
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. Optional flags:
- `-fuzztime`: total time or number of iterations; runs indefinitely by default.
- `-fuzzminimizetime`: time per minimization attempt; default 60 seconds. Set it to 0 to turn minimization off.
- `-parallel`: number of fuzzing processes; default `$GOMAXPROCS`. Setting `-cpu` has no effect.

`go clean -fuzzcache` clears the fuzz cache. Fuzzing support was added in Go 1.18.
Sources: doc/security/fuzz/index.md:181-199; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. The documents don't mention Django or Ruby on Rails. The closest material is a tutorial on writing a RESTful web service with Go and the Gin framework.
Sources: doc/tutorial/web-service-gin.md:6-35; doc/faq.md:202-219

## go-21
Answer: NOT DOCUMENTED. No document mentions Terraform, Ansible or provisioning infrastructure.
Sources: none

## go-22
Answer: NOT DOCUMENTED. No document covers training machine learning models or running a blockchain node in Go.
Sources: doc/index.html:extracted-lines:273-277

## go-23
Answer: NOT DOCUMENTED. The GC guide never states a default. It explains that GOGC is set through the `GOGC` environment variable or `SetGCPercent`, that `GOGC=off` turns the GC off, and it uses GOGC=100 as a worked example.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents don't give a module count for the public proxy. They only say that `https://proxy.golang.org,direct` is the default `GOPROXY` and describe how fallback works.
Sources: doc/go1.15.md:102-111; ref/mod.md:3713-3740