## rr-01
Answer: Not with rustc's default level. `-C opt-level=0` is rustc's default, and it turns off LLVM optimizations for the whole crate. `optimize(speed)` and `optimize(size)` do not turn them back on for the function that has the attribute. rustc still applies its own optimizations to that function, except inlining. Every form of the attribute is only a hint, and the compiler may ignore it.
Sources: attributes/codegen.md:271-297, attributes/codegen.md:356-361

## rr-02
Answer: Write `extern "efiapi"`. It is the ABI for UEFI functions and is only available on x86 and ARM targets, both 32-bit and 64-bit.
Sources: items/external-blocks.md:446-448

## rr-03
Answer: A closure gets an auto trait such as `Send` only if the types of all its captures have it. A closure that captures a `T` by shared reference and a `U` by value implements the auto traits that both `&T` and `U` implement. For `Send` this means: values captured by a non-unique shared reference must be `Sync`, and values captured by value (move or copy) must be `Send`. `&T` is `Send` only when `T` is `Sync`.
Sources: special-types-and-traits.md:156-177, types/closure.md:718-735

## rr-04
Answer: NOT DOCUMENTED. The documents only mention that `std::thread::spawn` sets up panic recovery for the new thread; they give no default stack size and no way to enlarge it.
Sources: panic.md:104-118, types/closure.md:816-819

## rr-05
Answer: No. When `self` is the last segment of a path, the part before it must resolve to a module, an enumeration or a trait. `type Ty = m::E::self;` works for an enum, but `S::self` for a struct is error E0223 ("Structs cannot be parents of `self`"). The same rule applies to `self` in `use` declarations.
Sources: paths.md:233-262, items/use-declarations.md:206-238

## rr-06
Answer: The follow-set rules apply to every possible number of repetitions, taking separators into account:
- Whatever comes after the repetition must be able to follow the contents of the repetition.
- Because the repetition can match zero times (`*` or `?`), whatever comes after must also be able to follow whatever comes before the repetition.
- The contents must be able to follow whatever comes before.
- If there is a separator, it must be able to follow the contents.
- With `*` or `+`, the contents must be able to follow themselves.
Sources: macros-by-example.md:686-724, macro-ambiguity.md:151

## rr-07
Answer: No. In procedural-macro token trees a negative sign can be part of an integer or float literal. But when a proc macro emits a negative literal, it is converted into two tokens: `-` and the literal. These may be wrapped in a group with an invisible delimiter (`Delimiter::None`) when that is needed to keep parsing priorities. In `macro_rules` tokens, `-1` is never one literal token either; the `-` is a separate operator token.
Sources: procedural-macros.md:334-370

## rr-08
Answer: A `loop` with `break` expressions diverges (and can have type `!`) only if all of its `break` operands diverge, for example `break panic!()` or `break loop {}`. If any `break` operand does not diverge, the loop does not diverge. Its type is then the least upper bound of the break operands; for example, `break 123i32` makes it `i32`.
Sources: expressions/loop-expr.md:401-447

## rr-09
Answer: No. `use` paths can bind enum variants, but they cannot import associated items, which include associated constants.
Sources: items/use-declarations.md:91-104, glossary.md:28-30

## rr-10
Answer: NOT DOCUMENTED. The documents only say that Rust releases every six weeks and how to find older versions of the Reference; they say nothing about declaring a minimum supported version.
Sources: introduction.md:8-16, crates-and-source-files.md:2-33

## rr-11
Answer: C string literals are only accepted in the 2021 edition or later. In earlier editions, `c"hello"` is lexed as the separate tokens `c` and `"hello"`, so an older crate rejects it. A C string literal may contain Unicode characters above U+007F, such as é. Each one is replaced by the bytes of its UTF-8 encoding.
Sources: tokens.md:381-396

## rr-12
Answer: On ARM (Thumb1) the `reg` class covers `r[0-7]`, with LLVM constraint `r`. On ARM the frame pointer is either `r7` or `r11` depending on the target, and it cannot be used as an input or output operand. So on a target where the frame pointer is `r7`, you cannot name `r7`. The table also lists `r6` on ARM as unsupported, because LLVM uses it internally as a base pointer for functions with complex stack frames.
Sources: inline-assembly.md:614-615, inline-assembly.md:854-861

## rr-13
Answer: For a macro, yes, it is an error. A name may not be resolved through a glob import when another candidate exists in an outer scope; the documents' example gives error E0659, "`ambig` is ambiguous". For a constant, no. These ambiguity errors apply only to expansion-time resolution. In the example, a constant reached through the inner glob resolves without error to the glob's value.
Sources: names/name-resolution.md:229-230, names/name-resolution.md:284-327

## rr-14
Answer: It does not compile. A variant without a value takes the previous discriminant plus one, which would be 256 here and overflows `u8`. It is an error to leave a discriminant unspecified when the previous one is the maximum value for the discriminant's size.
Sources: items/enumerations.md:214-230

## rr-15
Answer: NOT DOCUMENTED. The documents mention tail calls only as the WebAssembly `tail-call` target feature and say nothing about whether a recursive call in tail position uses more stack.
Sources: attributes/codegen.md:885-890, items/functions.md:114-131

## rr-16
Answer: Not as a whole. A pattern can mix move bindings and `ref` bindings, but this partially moves the value, and it cannot be used afterwards. In `let Person { name, ref age } = person;`, using `person` or `person.name` afterwards is an error. This applies only if the type cannot be copied.
Sources: patterns.md:342-359

## rr-17
Answer: `main` must take no arguments, and its return type must implement the `Termination` trait. Examples are `()`, `!`, and `impl std::process::Termination` returning `ExitCode::SUCCESS`. It must not declare any trait or lifetime bounds and must not have where clauses, so it cannot take generic bounds.
Sources: crates-and-source-files.md:54-74, special-types-and-traits.md:153

## rr-18
Answer: In general, prefer a constant. Use a static only if one of these is true:
- Large amounts of data are being stored.
- The single-address property of statics is required.
- Interior mutability is required.
Sources: items/static-items.md:132-138

## rr-19
Answer: No. An async block acts like a function boundary. `?` and `return` affect the output of the future, not the enclosing function: a propagated error becomes the future's result. `break` and `continue` cannot be used to jump out of an async block; `break` inside one is error E0267.
Sources: expressions/block-expr.md:196-215

## rr-20
Answer: NOT DOCUMENTED. The documents mention `HashMap` only in a `use` example and as an example of data structures whose key constraints must not be broken; they do not give an iteration order.
Sources: items/use-declarations.md:41-62, behavior-not-considered-unsafe.md:28-30

## rr-21
Answer: No. `no_std` stops `std` from being linked automatically and switches the prelude to `core`. It does not prevent `std` from being linked. Writing `extern crate std` in the crate or in one of its dependencies is still valid and links `std` into the program.
Sources: names/preludes.md:78-96

## rr-22
Answer: No. The attribute is unsafe because a custom symbol name can collide with another symbol and cause undefined behavior, so its form is `#[unsafe(export_name = "...")]`. Before the 2024 edition, it may be used without the `unsafe` qualification, so in a 2021-edition crate the `unsafe(...)` wrapper is optional.
Sources: abi.md:159-185

## rr-23
Answer: Put `#[no_link]` on the `extern crate` item, for example `#[no_link] extern crate other_crate;`, and the crate is not linked. The attribute may only be applied to an `extern crate` declaration. In other positions rustc ignores it but issues a lint warning, and this may become an error in the future. Only the first `no_link` on a declaration has effect.
Sources: items/extern-crates.md:64-95

## rr-24
Answer: No. Every closure implements `FnOnce`. Which other call traits it implements depends on what it does with its captured values, not on how it captures them. A `move` closure can still implement `FnMut` (if it does not move out of captures) or `Fn` (if it also does not mutate them).
Sources: types/closure.md:634-645

## rr-25
Answer: It depends on the variants. An enum marked `#[non_exhaustive]` whose variants are not themselves non-exhaustive can still be cast with `as`. If the enum contains even one variant marked `#[non_exhaustive]`, casting it in another crate is an error. Within the defining crate, `non_exhaustive` has no effect.
Sources: attributes/type_system.md:20-21, attributes/type_system.md:170-203
