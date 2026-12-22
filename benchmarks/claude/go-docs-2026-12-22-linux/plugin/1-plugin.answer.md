## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because it was often used to build hard-to-read expressions, and the `if-else` form is clearer even though it is longer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/faq.md:1306; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map, and on a slice it sets all elements to their zero value. `reflect.Value.Clear` does the same thing.
Sources: doc/go1.21.md:38-52; doc/go1.21.md:932-938

## go-04
Answer: Not since Go 1.22. Before then, a "for" loop's variables were created once and updated on each iteration, so closures shared them. In Go 1.22 each iteration creates new variables. This applies to files that require Go 1.22 or newer through go.mod or a build constraint, and `vet` no longer reports these references in such files. In older code, you bind the value per iteration, for example by passing it as an argument to the closure.
Sources: doc/go1.22.md:26-34; doc/go1.22.md:129-143; doc/faq.md:1481-1518

## go-05
Answer: Starting with Go 1.25, on Linux the runtime looks at the CPU bandwidth limit of the cgroup the process runs in. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the limit. On all operating systems, the runtime also updates `GOMAXPROCS` periodically when the CPU count or the cgroup limit changes. Before Go 1.25, the default was `runtime.NumCPU`. In Kubernetes the cgroup limit usually corresponds to the "CPU limit" option. The "CPU requests" option is not considered.
Sources: doc/go1.25.md:100-112

## go-06
Answer: Benchmarks showed about 5% better performance and binaries about 2% smaller. In Go 1.17 it was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`). Small overhead can come from adapters when assembly is called indirectly through a func value, or when Go functions are called from assembly.
Sources: doc/go1.17.md:371-403

## go-07
Answer: Use `0b` or `0B`, for example `0b1011`. This was added in Go 1.13. Yes, digits can be grouped with underscores, for example `0b_1010_0110`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:37-57

## go-08
Answer: Since Go 1.24. The feature can still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting was to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. Set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and other memory the runtime manages, and it is respected even with `GOGC=off`. Small limits, around tens of MB or less, are less likely to be respected.
Sources: doc/go1.19.md:149-171; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which turns on toolchain switching. The form `<name>+auto`, for example `go1.21.3+auto`, sets the starting default. The go.mod `toolchain` directive suggests a minimum toolchain, for example `toolchain go1.21.0`. It only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:47-60; ref/mod.md:629-650; doc/go1.21.md:174-176

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it. PGO was a preview in Go 1.20.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database system and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:5-12

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` carries no stability guarantees.
Sources: doc/modules/version-numbers.md:73-75; doc/modules/version-numbers.md:146-149; doc/modules/release-workflow.md:97-101

## go-15
Answer: The lexical section lists `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference also documents the `toolchain`, `godebug` and `ignore` directives.
Sources: ref/mod.md:397-399; ref/mod.md:629-677; ref/mod.md:756-782

## go-16
Answer: The go command tries each URL in `GOPROXY` in order. If a proxy answers 404 (Not Found) or 410 (Gone) and its URL is followed by a comma, the command moves on to the next URL. Any other error stops the lookup. If the URL is followed by a pipe (`|`), the command falls back to the next URL after any error. The default list is `https://proxy.golang.org,direct`.
Sources: ref/mod.md:4463-4479; ref/mod.md:3713-3740; doc/modules/managing-dependencies.md:560-568

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 + 1 + 1). Yes, the root set (stacks and globals) counts, but only since Go 1.18; before that only the live heap counted. The formula is: target heap = live heap + (live heap + GC roots) × GOGC/100.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init` followed by the module path, for example `$ go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz=Fuzz`. Without `-fuzz`, `go test` (or `go test -run=FuzzReverse`) only runs the seed inputs. Fuzz tests must be in `*_test.go` files.
Sources: doc/tutorial/fuzz.md:293-319; doc/security/fuzz/index.md:43

## go-20
Answer: NOT DOCUMENTED. The documents never mention Django or Ruby on Rails, and they do not cover deploying a Go service with them.
Sources: none

## go-21
Answer: NOT DOCUMENTED. The documents never mention Terraform or Ansible; the FAQ only notes that Docker and Kubernetes are written in Go.
Sources: doc/faq.md:202-219

## go-22
Answer: NOT DOCUMENTED. The documents do not cover training machine learning models or running blockchain nodes in Go.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide shows examples with GOGC set to 100, 50 and 200, and explains that GOGC can be set with the `GOGC` environment variable or `SetGCPercent`, and turned off with `GOGC=off`. It never says what the default value is.
Sources: doc/gc-guide.html:extracted-lines:93-127

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as the default public Google-run module mirror, but they give no count of the modules it serves.
Sources: doc/modules/managing-dependencies.md:550-568; ref/mod.md:3491-3522; doc/go1.13.md:23-30