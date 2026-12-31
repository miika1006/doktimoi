## rr-01
Answer: No, not fully. With `rustc`, `-C opt-level=0` is the default and turns off LLVM optimizations for the whole crate. `optimize(speed)` and `optimize(size)` do not turn them back on for the function that has the attribute. `rustc` still applies its own optimizations to that function, but not inlining. In every form the attribute is only a hint, and the compiler may ignore it.
Sources: attributes/codegen.md:271-297, attributes/codegen.md:356-361

## rr-02
Answer: Write `extern "efiapi"`, the ABI used for UEFI functions. It is only available on x86 and ARM targets, both 32-bit and 64-bit.
Sources: items/external-blocks.md:446-448

## rr-03
Answer: The closure must be `Send`. A closure that captures a `T` by shared reference and a `U` by value gets any auto trait that both `&T` and `U` have. For `Send`, every value captured by non-unique immutable (shared) reference must be `Sync`, and every value captured by copy or move (or by unique immutable or mutable reference) must be `Send`. So `T: Sync` and `U: Send`.
Sources: special-types-and-traits.md:156-177, types/closure.md:718-735

## rr-04
Answer: NOT DOCUMENTED. The documents mention `std::thread::spawn` only in connection with panic recovery, and they say nothing about thread stack size.
Sources: panic.md:115-118, inline-assembly.md:1351-1355

## rr-05
Answer: No. In paths, structs cannot be parents of `self`, so `type Ty = S::self;` is an error (E0223). Modules, enumerations and traits can be parents of `self`, for example `m::E::self`. The same rule applies to `self` in `use` brace syntax.
Sources: paths.md:244-262, items/use-declarations.md:221-237

## rr-06
Answer: If the repetition can match zero times (`*` or `?`), whatever comes after it must be able to follow whatever comes before it. Whatever comes after must also be able to follow the contents of the repetition. In general, a nonterminal matched by a metavariable must be followed by a token that is allowed after that kind of fragment (its follow set). If there is a separator, it must be able to follow the contents. With `*` or `+`, the contents must be able to follow themselves. These rules apply to every possible number of expansions.
Sources: macros-by-example.md:684-724, macro-ambiguity.md:75-76

## rr-07
Answer: Not necessarily. Inside procedural macros, a negative sign can be part of an integer or float literal. When a proc macro emits a negative literal, it is converted into two tokens, the `-` and the literal. Those may be wrapped in a group with an invisible delimiter (`Delimiter::None`) when that is needed to keep parsing priorities. In `macro_rules` token trees, `-1` is never one literal; the `-` is a separate operator token.
Sources: procedural-macros.md:339-380

## rr-08
Answer: Only when every `break` operand diverges, for example `break loop {}` or `break panic!()`. In that case the `loop` also diverges and can have type `!`. If any break operand does not diverge, the loop does not diverge. Its type is then the least upper bound of the break operands, for example `i32`.
Sources: expressions/loop-expr.md:401-447

## rr-09
Answer: No. `use` paths cannot import associated items, which include associated constants. They can import enum variants. Type-relative imports such as `use m::E::C;` fail with "Unresolved import" (E0432).
Sources: items/use-declarations.md:91-104, names/name-resolution.md:73-112

## rr-10
Answer: NOT DOCUMENTED. The documents only explain Rust's release schedule (a new release every six weeks) and where to find versions of the Reference. They do not explain how to declare a minimum supported Rust version.
Sources: introduction.md:10-16

## rr-11
Answer: C string literals are accepted only in the 2021 edition or later. In earlier editions, `c"hello"` is lexed as two tokens, `c ""`. A character above U+007F, such as é, is allowed and is replaced with the bytes of its UTF-8 encoding. For example, `c"æ"` equals `c"\xC3\xA6"`.
Sources: tokens.md:381-396

## rr-12
Answer: On ARM (Thumb1), the `reg` class gives `r0` to `r7`. On ARM, the frame pointer is `r7` or `r11` depending on the target, and it cannot be used as an input or output. So on a target where the frame pointer is `r7`, you cannot name `r7`. `r6` is also unsupported as an operand on ARM, because LLVM uses it internally as a base pointer. Reserved registers may still be allocated for `reg` operands in some cases.
Sources: inline-assembly.md:613-616, inline-assembly.md:854-890

## rr-13
Answer: For a macro, yes, it is an error. Names in imports and macro invocations may not be resolved through a glob import when another candidate exists in an outer scope (error E0659). For a constant, no. These ambiguity errors only apply at expansion time, and having several candidates in later resolution stages is not an error. The constant resolves to the closest candidate, which is the inner glob import.
Sources: names/name-resolution.md:229-326

## rr-14
Answer: It is a compile error. A variant with no discriminant gets the previous value plus one, which would be 256 and overflows `u8`. It is an error to have an unspecified discriminant when the previous discriminant is the maximum value for the discriminant's size.
Sources: items/enumerations.md:180-232

## rr-15
Answer: NOT DOCUMENTED. The Reference does not specify which optimizations are allowed or disallowed. It mentions "tail-call" only as a WebAssembly target feature.
Sources: introduction.md:36-40, attributes/codegen.md:885-890

## rr-16
Answer: Not as a whole. In `let Person { name, ref age } = person;`, `name` is moved out and `age` is borrowed. Using `person` as a whole, or `person.name`, is then an error because of the partial move.
Sources: patterns.md:345-359

## rr-17
Answer: The return type must implement the `Termination` trait. Examples include `()`, `!`, and `impl Termination` such as `ExitCode`. `main` must take no arguments, must not declare any trait or lifetime bounds, and must not have where clauses, so generic bounds are not allowed.
Sources: crates-and-source-files.md:54-74, special-types-and-traits.md:151-153

## rr-18
Answer: In general, prefer constants. Use a static only if you store a large amount of data, need the single-address property of statics, or need interior mutability. Constants are inlined wherever they are used, and references to the same constant are not guaranteed to point to the same address.
Sources: items/static-items.md:132-138, items/constant-items.md:13-14

## rr-19
Answer: No. An async block acts like a function boundary. `?` and `return` affect the output of the future, not the enclosing function, so an error propagated with `?` becomes the future's result. `break` and `continue` cannot branch out of an async block; it is error E0267.
Sources: expressions/block-expr.md:196-215

## rr-20
Answer: NOT DOCUMENTED. The documents mention `HashMap` only in import examples and as a data structure whose key-modification constraints are not checked by unsafety rules. They say nothing about iteration order.
Sources: items/use-declarations.md:41-60, behavior-not-considered-unsafe.md:26-28

## rr-21
Answer: No. `no_std` only stops `std` from being linked automatically and switches the prelude to `core`. It does not prevent the standard library from being linked. The crate itself, or any of its dependencies, may still write `extern crate std`, and that links `std` into the program.
Sources: names/preludes.md:78-108

## rr-22
Answer: No. `export_name` is an unsafe attribute, because a custom symbol name may collide with another symbol and cause undefined behavior. Before the 2024 edition, however, it may be used without the `unsafe` qualification, so in a 2021 crate it is optional.
Sources: abi.md:172-183

## rr-23
Answer: Put `#[no_link]` on the `extern crate` item, for example `#[no_link] extern crate other_crate;`. This prevents linking the crate and is useful when you only need its macros. It may only be applied to an `extern crate` declaration. In other positions `rustc` ignores it and warns through a lint, and this may become an error in the future.
Sources: items/extern-crates.md:64-93

## rr-24
Answer: No. Which call traits a closure has depends on what it does with captured values, not how it captures them. A `move` closure can still implement `Fn` or `FnMut`. Every closure implements `FnOnce`. It implements `FnMut` if it does not move out of captures, and `Fn` if it also does not mutate them.
Sources: types/closure.md:634-645

## rr-25
Answer: Yes, if no variant of the enum is itself marked `#[non_exhaustive]`. An enum marked `#[non_exhaustive]` whose variants are all ordinary can still be cast with `as`. If the enum from another crate has even one variant marked `#[non_exhaustive]`, `as` casts are an error.
Sources: attributes/type_system.md:171-200
