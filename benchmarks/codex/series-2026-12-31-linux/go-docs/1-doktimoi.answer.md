## go-01
Answer: No. Go has no ternary operator (`?:`). Use `if cond { n = a } else { n = b }`.
Sources: doc/faq.md:1524-1540

## go-02
Answer: Do not communicate by sharing memory. Instead, share memory by communicating.
Sources: doc/faq.md:1306-1306

## go-03
Answer: Go 1.21 introduced `clear`, which deletes all entries from a map and sets every element of a slice to its zero value.
Sources: doc/go1.21.md:36-38, doc/go1.21.md:46-66

## go-04
Answer: Since Go 1.22, variables declared by a `for` loop are created anew for each iteration. Previously, closures shared the same loop variable.
Sources: doc/go1.22.md:26-47, doc/faq.md:1499-1518

## go-05
Answer: Since Go 1.25, on Linux the runtime defaults to the lower of the available logical CPU count and the cgroup CPU bandwidth limit. It considers Kubernetes CPU limits but ignores CPU requests. It periodically updates `GOMAXPROCS` unless manually set or automatic updates are disabled.
Sources: doc/go1.25.md:104-118

## go-06
Answer: Go 1.17 benchmarks showed about a 5% performance improvement. The convention was initially enabled on `linux/amd64`, `darwin/amd64`, and `windows/amd64`.
Sources: doc/go1.17.md:371-382

## go-07
Answer: Use `0b` or `0B`. Underscores may separate digits or follow the prefix immediately, as in `0b_1010_0110`.
Sources: doc/go1.13.md:34-44, doc/go1.13.md:54-63

## go-08
Answer: Go 1.24.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. Set it with `GOMEMLIMIT`.
Sources: doc/go1.19.md:150-162

## go-10
Answer: `GOTOOLCHAIN` defaults to `auto`. The `toolchain` directive suggests a minimum toolchain, which may be newer than the mandatory minimum specified by `go`.
Sources: doc/toolchain.md:47-60, doc/go1.21.md:167-176

## go-11
Answer: Yes, since Go 1.21, profile-guided optimization is enabled by default when the main package directory contains a `default.pgo` profile.
Sources: doc/go1.21.md:258-279

## go-12
Answer: Two idle connections by default. Change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders vary by database and driver. For example, PostgreSQL's `pq` driver uses `$1` instead of `?`.
Sources: doc/database/querying.md:59-62

## go-14
Answer: No. A beta pre-release is considered unstable and carries no backward-compatibility guarantee.
Sources: ref/mod.md:130-133

## go-15
Answer: The module reference lists `module`, `go`, `require`, `replace`, `exclude`, and `retract`. Later releases also document `toolchain`, `godebug`, `tool`, and `ignore`.
Sources: ref/mod.md:397-401, ref/mod.md:462-485, doc/go1.21.md:167-176, doc/go1.23.md:73-95, doc/go1.24.md:33-41, doc/go1.25.md:25-67

## go-16
Answer: If no modules are found, the command tries the next `GOPROXY` entry and reports an error if none remain. If modules are found but none contain the package, it reports an error. Comma-separated proxies permit fallback on HTTP 404 or 410, while pipe-separated proxies permit fallback on any error.
Sources: ref/mod.md:303-335, ref/mod.md:4467-4484

## go-17
Answer: 5 MiB of new memory. Since Go 1.18, the root set counts, so the calculation is `(8 + 1 + 1) × 50% = 5 MiB`. Earlier versions counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:99-103

## go-18
Answer: `go mod init example/hello`
Sources: doc/tutorial/getting-started.html:extracted-lines:56-59

## go-19
Answer: Run `go test -fuzz=Fuzz` to start fuzzing. Optionally add `-fuzztime 10s` to limit the duration. Run `go test` without `-fuzz` to check seed inputs without generating new ones.
Sources: doc/tutorial/fuzz.md:293-315

## go-20
Answer: NOT DOCUMENTED. The supplied documentation contains no instructions for deploying a Go service with Django or Ruby on Rails.
Sources: none

## go-21
Answer: NOT DOCUMENTED. The supplied documentation contains no provisioning instructions for Terraform or Ansible.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The supplied documentation provides no procedure for training a machine learning model or running a blockchain node in Go.
Sources: doc/index.html:extracted-lines:269-273, doc/security/threat-model.md:1-5, doc/tutorial/workspaces.md:269-279

## go-23
Answer: NOT DOCUMENTED. The GC guide uses `GOGC=100` in examples and explains how to configure it, but does not identify a default value.
Sources: doc/gc-guide.html:extracted-lines:93-119, doc/gc-guide.html:extracted-lines:129-157

## go-24
Answer: NOT DOCUMENTED. The documentation identifies `proxy.golang.org` as a public module mirror operated by Google but gives no count of the modules it serves.
Sources: doc/modules/managing-dependencies.md:550-553, ref/mod.md:3875-3887