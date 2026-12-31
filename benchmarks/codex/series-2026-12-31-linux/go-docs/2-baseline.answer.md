## go-01
Answer: No. Go has no ternary operator. Use an `if`/`else` statement to assign the appropriate value.
Sources: doc/faq.md:1522-1534

## go-02
Answer: Share memory by communicating through channels. Structure the program so that only one goroutine at a time is responsible for a particular piece of data.
Sources: doc/faq.md:1297-1308

## go-03
Answer: Go 1.21 introduced `clear`. It deletes all elements from a map and sets every element of a slice to its zero value.
Sources: doc/go1.21.md:47-50

## go-04
Answer: Since Go 1.22, variables declared by a `for` loop are created anew for each iteration, so closures capture separate variables. Earlier Go versions shared the same variables across iterations.
Sources: doc/go1.22.md:26-32, doc/go1.22.md:134-143

## go-05
Answer: Since Go 1.25, Linux defaults `GOMAXPROCS` to the lower of the available logical CPU count and the cgroup CPU bandwidth limit, if present. Kubernetes CPU limits count, but CPU requests are ignored. The runtime periodically updates the value unless automatic behavior is disabled or `GOMAXPROCS` is set manually.
Sources: doc/go1.25.md:96-118

## go-06
Answer: Go 1.17 benchmarks showed about a 5% performance improvement on `linux/amd64`, `darwin/amd64`, and `windows/amd64`. Go 1.18 extended support to all operating systems on `amd64`, `arm64`, `ppc64`, and `ppc64le`, with typical improvements of 10% or more on 64-bit ARM and PowerPC.
Sources: doc/go1.17.md:374-381, doc/go1.18.md:475-483

## go-07
Answer: Use `0b` or `0B`. Underscores may group digits, either between two digits or between the prefix and the first digit.
Sources: doc/go1.13.md:37-39, doc/go1.13.md:55-57

## go-08
Answer: Go 1.24.
Sources: doc/go1.24.md:21-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. Set it with the `GOMEMLIMIT` environment variable or `runtime/debug.SetMemoryLimit`.
Sources: doc/go1.19.md:151-162

## go-10
Answer: Standard Go toolchains default to `GOTOOLCHAIN=auto`. The `toolchain` directive suggests a toolchain when the main module's default toolchain is older. The `go` directive specifies the required minimum Go version. Repackaged toolchains may change the default, and a missing default falls back to `local`.
Sources: doc/toolchain.md:208-212, ref/mod.md:551-561, ref/mod.md:627-634

## go-11
Answer: Since Go 1.21, `-pgo=auto` is the default. The `go` command enables profile-guided optimization when it finds `default.pgo` in the main package's directory.
Sources: doc/go1.21.md:180-186

## go-12
Answer: Two idle connections by default.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Placeholders vary by database system and driver. For example, PostgreSQL's `pq` driver uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:23-25

## go-14
Answer: No. A beta is a pre-release and carries no stability or backward-compatibility guarantee.
Sources: doc/modules/version-numbers.md:74-78, doc/modules/release-workflow.md:97-101

## go-15
Answer: `module`, `go`, `require`, `replace`, `exclude`, and `retract` are explicitly listed in the reference's keyword section. The reference also documents `toolchain`, `godebug`, `tool`, and `ignore` as valid directives.
Sources: ref/mod.md:397-398, ref/mod.md:627-634, ref/mod.md:652-657, ref/mod.md:725-730, ref/mod.md:754-759

## go-16
Answer: If no modules are found, the `go` command tries the next `GOPROXY` entry and reports an error if none remain. If modules are found but none contain the package, it reports an error. Comma-separated entries allow fallback only on HTTP 404 or 410, while pipe-separated entries allow fallback on any error.
Sources: ref/mod.md:303-311, ref/mod.md:2896-2903

## go-17
Answer: 5 MiB of new memory. Since Go 1.18, GOGC includes the root set, so the calculation is `(8 + 1 + 1) × 50% = 5 MiB`. Earlier versions counted only the live heap.
Sources: doc/gc-guide.html:435-451

## go-18
Answer: `go mod init example/hello`
Sources: doc/tutorial/getting-started.html:103-125

## go-19
Answer: Run `go test -fuzz=FuzzTestName`, substituting the fuzz test's name. Fuzzing runs indefinitely by default. Use `-fuzztime=30s`, for example, to limit it to 30 seconds.
Sources: doc/security/fuzz/index.md:179-196, doc/tutorial/fuzz.md:695-699

## go-20
Answer: NOT DOCUMENTED. The documentation explains how to build a RESTful Go web service using Gin but provides no deployment instructions for Django or Ruby on Rails.
Sources: doc/tutorial/web-service-gin.md:1-16

## go-21
Answer: NOT DOCUMENTED. The FAQ identifies Docker and Kubernetes as cloud infrastructure projects written in Go but provides no provisioning instructions for Terraform or Ansible.
Sources: doc/faq.md:200-206

## go-22
Answer: NOT DOCUMENTED. The FAQ mentions Go's use in large-scale data processing but provides no instructions for training machine learning models or running blockchain nodes.
Sources: doc/faq.md:187-198

## go-23
Answer: NOT DOCUMENTED. The GC guide uses GOGC values of 50, 100, and 200 as examples and explains how to configure GOGC without specifying its default value.
Sources: doc/gc-guide.html:435-451, doc/gc-guide.html:481-492

## go-24
Answer: NOT DOCUMENTED. The module reference identifies `proxy.golang.org` as a public module proxy operated by Google but gives no count of the modules it serves.
Sources: ref/mod.md:3878-3887