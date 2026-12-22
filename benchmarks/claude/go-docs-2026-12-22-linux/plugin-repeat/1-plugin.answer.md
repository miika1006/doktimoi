All 24 questions are answered below from the documentation. Five are not documented: go-20, go-21, go-22, go-23 and go-24.

## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The `if`/`else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/faq.md:1306-1310; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. The same release added the matching `reflect.Value.Clear` method.
Sources: doc/go1.21.md:38, 46-50; doc/go1.21.md:932-937

## go-04
Answer: No, not since Go 1.22. Before 1.22, the variables declared by a `for` loop were created once and updated on each iteration, so closures shared them. The old workaround was to pass the variable to the closure as an argument. From Go 1.22, each iteration creates new variables, which avoids accidental sharing.
Sources: doc/go1.22.md:30-32; doc/faq.md:1481-1494

## go-05
Answer: This applies from Go 1.25. On Linux, the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes, this limit usually corresponds to the "CPU limit" option. The runtime ignores the "CPU requests" option. On all operating systems, the runtime also updates `GOMAXPROCS` periodically when the CPU count or the cgroup limit changes. Both behaviours turn off if you set `GOMAXPROCS` yourself, either with the environment variable or with `runtime.GOMAXPROCS`. You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:104-121

## go-06
Answer: Go 1.17 introduced the register-based calling convention. Benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:373-381

## go-07
Answer: Use the prefix `0b` or `0B`, as in `0b1011`. This arrived in Go 1.13. Yes, digits can be grouped with underscores, as in `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-44, 51-57

## go-08
Answer: Since Go 1.24, a type alias can be parameterized like a defined type. In 1.24 you could still turn the feature off with `GOEXPERIMENT=noaliastypeparams`, but that setting was due to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. You set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. It works together with `GOGC` and still applies when `GOGC=off`.
Sources: doc/go1.19.md:150-166; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. The `toolchain` directive in `go.mod` (for example `toolchain go1.21.0`) declares a suggested toolchain. That version cannot be lower than the one in the `go` directive. The directive only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:47-60; ref/mod.md:629-650

## go-11
Answer: Yes, since Go 1.21, as long as a profile is present. PGO turns on by default for binaries that have a `default.pgo` profile in the main package's directory, and `go build` finds that file automatically. You can also pass a profile path directly, for example `-pgo=/tmp/foo.pprof`, or use `-pgo=off` to turn PGO off. Go 1.20 added PGO as a preview, with `-pgo=auto` looking for `default.pgo`.
Sources: doc/go1.21.md:260-268; doc/pgo.md:55-56, 65; doc/go1.20.md:151-162

## go-12
Answer: Two. By default an `sql.DB` keeps two idle connections at any moment. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database system and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:23-25; doc/database/querying.md:59-62

## go-14
Answer: No. A pre-release version such as an alpha or beta (for example `vx.x.x-beta.2`) carries no stability guarantees.
Sources: doc/modules/version-numbers.md:146-149; doc/modules/release-workflow.md:99-104

## go-15
Answer: The documents give two lists that don't match.
- The lexical section lists the keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`.
- The grammar also includes `tool` and `ignore` directives.
- A separate section documents a `toolchain` directive.
Sources: ref/mod.md:381-416, 471-495, 629-650

## go-16
Answer: A proxy signals that it doesn't have a module by returning 404 (Not Found) or 410 (Gone). What happens next depends on the separator after that proxy in `GOPROXY`:
- **Comma:** the go command moves to the next URL after a 404 or 410. Any other error stops the lookup.
- **Pipe (`|`):** it moves to the next source after any error, including timeouts.

With the default `https://proxy.golang.org,direct`, a 404 or 410 makes it connect directly to the module's version control system.
Sources: ref/mod.md:4463-4483; ref/mod.md:3875-3887

## go-17
Answer: 5 MiB. That is 50% of the 10 MiB of GC work (8 MiB heap + 1 MiB stacks + 1 MiB globals), using the formula (Live heap + GC roots) × GOGC / 100. Yes, the root set counts, but only as of Go 1.18. Before that, GOGC counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init`, given the module path. The tutorial uses `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz=Fuzz`. `go test` also accepts `-fuzztime` and `-fuzzminimizetime`, and `go clean -fuzzcache` clears the fuzz cache. These options date from Go 1.18.
Sources: doc/tutorial/fuzz.md:308-310; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. The documents don't mention Django or Ruby on Rails, and they have no guide on deploying a Go service.
Sources: doc/faq.md:371-395; doc/jsonv2-migration.md:248-255

## go-21
Answer: NOT DOCUMENTED. The search found nothing on Terraform or Ansible.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents don't cover machine learning or blockchain nodes; they only point to the Go Wiki for more learning resources.
Sources: doc/index.html:extracted-lines:273-277; doc/faq.md:2048-2057

## go-23
Answer: NOT DOCUMENTED. The GC guide says GOGC is set with the `GOGC` environment variable or `debug.SetGCPercent`, and that `GOGC=off` turns the GC off. Its examples use GOGC 100, but it never says 100 is the default.
Sources: doc/gc-guide.html:extracted-lines:93-119; doc/go1.9.md:291-296

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as a public module proxy operated by Google, but give no number of modules it serves.
Sources: ref/mod.md:3875-3887; ref/mod.md:4736-4739