## go-01
Answer: No. Go has no ternary operator. Use an `if`/`else` statement to assign the appropriate value.
Sources: doc/faq.md:1522-1534

## go-02
Answer: Do not communicate by sharing memory. Instead, share memory by communicating. Use channels so that only one goroutine at a time is responsible for a particular piece of data.
Sources: doc/faq.md:1298-1308

## go-03
Answer: Go 1.21 introduced `clear`. It deletes all elements from a map and sets every element of a slice to its zero value.
Sources: doc/go1.21.md:46-50

## go-04
Answer: Since Go 1.22, each iteration creates fresh variables declared by the loop, so closures capture separate variables. Earlier versions shared them across iterations.
Sources: doc/go1.22.md:24-32, doc/go1.22.md:135-143

## go-05
Answer: Since Go 1.25, on Linux the runtime defaults to the lower of the available logical CPU count and the cgroup CPU bandwidth limit, periodically updating it as conditions change. Kubernetes CPU limits count, but CPU requests are ignored. Manually setting `GOMAXPROCS` disables both automatic behaviors.
Sources: doc/go1.25.md:96-118

## go-06
Answer: Go 1.17 benchmarks showed about 5% faster performance on `linux/amd64`, `darwin/amd64`, and `windows/amd64`. Go 1.18 extended support to all operating systems on `amd64`, `arm64`, `ppc64`, and `ppc64le`, with typical gains of 10% or more on ARM64 and PowerPC64. Later releases added `loong64` and `s390x`.
Sources: doc/go1.17.md:374-381, doc/go1.18.md:475-483, doc/go1.22.md:883-884, doc/go1.26.md:750

## go-07
Answer: Use `0b` or `0B`. Underscores may group digits and may appear between digits or immediately after the prefix, as in `0b_1010_0110`.
Sources: doc/go1.13.md:37-39, doc/go1.13.md:54-57

## go-08
Answer: Go 1.24.
Sources: doc/go1.24.md:21-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. Set it with the `GOMEMLIMIT` environment variable or `runtime/debug.SetMemoryLimit`.
Sources: doc/go1.19.md:151-159

## go-10
Answer: Standard Go toolchains default to `GOTOOLCHAIN=auto`. The `toolchain` directive suggests a minimum toolchain when the main module's default toolchain is older. The `go` directive specifies the required minimum Go version. Repackaged toolchains may change the default, and a missing default falls back to `local`.
Sources: doc/toolchain.md:205-212, ref/mod.md:551-557, ref/mod.md:627-634

## go-11
Answer: Since Go 1.21, `-pgo=auto` is the default. The `go` command automatically enables PGO when it finds a CPU profile named `default.pgo` in the main package's directory.
Sources: doc/go1.21.md:180-186, doc/pgo.md:55-62

## go-12
Answer: Two idle connections by default.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Placeholders vary by database and driver. For example, PostgreSQL's `pq` driver uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:23-25

## go-14
Answer: No. A beta pre-release carries no stability or backward-compatibility guarantee.
Sources: doc/modules/version-numbers.md:74-79, doc/modules/release-workflow.md:97-101

## go-15
Answer: The documented directives are `module`, `go`, `toolchain`, `godebug`, `require`, `tool`, `ignore`, `exclude`, `replace`, and `retract`. The module reference's lexical keyword list omits `toolchain`, `godebug`, `tool`, and `ignore`, although their individual sections document them.
Sources: ref/mod.md:397-398, ref/mod.md:477-484, ref/mod.md:627-634, ref/mod.md:652-662, ref/mod.md:725-739, ref/mod.md:754-768

## go-16
Answer: If no modules are found, the `go` command tries the next `GOPROXY` entry and reports an error if none remain. If it finds modules but none contain the requested package, it reports an error immediately. With the default proxy configuration, HTTP 404 or 410 triggers direct version-control access.
Sources: ref/mod.md:303-311, ref/mod.md:3876-3887

## go-17
Answer: 5 MiB of new memory. Since Go 1.18, GOGC includes the root set, so the calculation is `(8 + 1 + 1) × 50% = 5 MiB`. Earlier versions counted only the live heap.
Sources: doc/gc-guide.html:430-451

## go-18
Answer: `go mod init example/hello`
Sources: doc/tutorial/getting-started.html:104-125

## go-19
Answer: Run `go test -fuzz=FuzzTestName`, substituting your fuzz test's name. Fuzzing runs indefinitely by default. Use `-fuzztime 30s` to limit it to 30 seconds.
Sources: doc/security/fuzz/index.md:181-196, doc/tutorial/fuzz.md:695-699

## go-20
Answer: NOT DOCUMENTED. The documentation explains how to build a RESTful Go service using Gin, but provides no deployment instructions for Django or Ruby on Rails.
Sources: doc/tutorial/web-service-gin.md:6-21, doc/index.html:30-45

## go-21
Answer: NOT DOCUMENTED. The FAQ identifies Docker and Kubernetes as cloud infrastructure projects written in Go but gives no Terraform or Ansible provisioning instructions.
Sources: doc/faq.md:198-208

## go-22
Answer: NOT DOCUMENTED. The documentation lists tutorials on Go programming, modules, web services, generics, fuzzing, and database access, but none on training machine learning models or running blockchain nodes.
Sources: doc/index.html:30-45, doc/index.html:193-194

## go-23
Answer: NOT DOCUMENTED. The GC guide uses GOGC values of 50, 100, and 200 as examples and explains how to configure GOGC, but does not state its default value.
Sources: doc/gc-guide.html:430-451, doc/gc-guide.html:481-491, doc/go1.9.md:291-296

## go-24
Answer: NOT DOCUMENTED. The documentation identifies `proxy.golang.org` as a public module proxy operated by Google but gives no count of the modules it serves.
Sources: ref/mod.md:3876-3887, doc/modules/managing-dependencies.md:551-567