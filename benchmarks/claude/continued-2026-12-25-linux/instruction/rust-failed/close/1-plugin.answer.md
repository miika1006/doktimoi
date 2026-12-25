## rr-01
Answer: No, not at the default level. With `rustc`, `-C opt-level=0` (the default) turns off LLVM optimizations for the whole crate, and `optimize(speed)` and `optimize(size)` do not turn them back on for the function that has the attribute. `rustc` still applies its own optimizations to that function, except inlining. In every form, `optimize` is only a hint that the compiler may ignore.
Sources: attributes/codegen.md:271-297, attributes/codegen.md:356-361

## rr-02
Answer: Write `extern "efiapi"`, the ABI used for UEFI functions. It is only available on x86 and ARM targets, both 32-bit and 64-bit.
Sources: items/external-blocks.md:446-448

## rr-03
Answer: A closure that captures a `T` by shared reference and a `U` by value implements an auto trait such as `Send` only if both `&T` and `U` implement it. Since `&T` is `Send` only when `T` is `Sync`, the value captured by reference must be `Sync` and the value captured by value must be `Send`. More generally, the values captured by non-unique immutable reference must be `Sync`, and those captured by unique immutable or mutable reference, copy or move must be `Send`.
Sources: special-types-and-traits.md:173-177, types/closure.md:718-735

## rr-04
Answer: NOT DOCUMENTED. The documents mention `std::thread::spawn` only in connection with panic recovery and say nothing about thread stack size or how to change it.
Sources: panic.md:115-118, items/static-items.md:4-42

## rr-05
Answer: No. Only modules, enumerations and traits can be the parent of `self`. `type Ty = S::self;` for a struct is an error (E0223), while `m::E::self` for an enum is allowed. The same rule applies to `self` inside braces in `use` declarations.
Sources: paths.md:244-262, items/use-declarations.md:221-242

## rr-06
Answer: The rules apply to every possible number of expansions. If the repetition can match zero times (`*` or `?`), whatever comes after it must be able to follow whatever comes before it. In addition, the token after the repetition must be able to follow the repetition's contents. If there is a separator, it must be able to follow the contents. If the repetition can repeat (`*` or `+`), the contents must be able to follow themselves. In general, a metavariable nonterminal must be followed by a token from its allowed follow set.
Sources: macros-by-example.md:684-690, macros-by-example.md:716-724, macro-ambiguity.md:75-76

## rr-07
Answer: No. A procedural macro's own token trees can include negation as part of integer and float literals. But when a negative literal is emitted from a proc macro, it is converted into two tokens (`-` and the literal). These may be wrapped in a group with an implicit (`None`) delimiter when that is needed to keep parsing priorities. In `macro_rules`, `-1` is never a single literal token either. The conversion may happen lazily.
Sources: procedural-macros.md:339-380

## rr-08
Answer: Only when every `break` operand diverges, for example `break loop {}` or `break panic!()`. Then the loop also diverges and can have type `!`. If any break operand does not diverge, the loop does not diverge: its type is the least upper bound of the break operands (for example `i32`), which gives an "expected `!`" error. A `loop` with no `break` at all diverges and has type `!`.
Sources: expressions/loop-expr.md:401-447, expressions/loop-expr.md:33-49

## rr-09
Answer: No. `use` paths can import enum variants, but they cannot import associated items. Associated constants are associated items. For example, `use m::E::C;` for an associated constant gives "Unresolved import" (E0432), because type-relative paths cannot be resolved when imports are resolved. Inside expressions, such paths (for example `m::E::C`) do work.
Sources: items/use-declarations.md:91-104, names/name-resolution.md:73-112

## rr-10
Answer: NOT DOCUMENTED. The documents only say that Rust releases a new version every six weeks and how to find older versions of the Reference; they do not describe declaring a minimum supported Rust version.
Sources: introduction.md:10-16, procedural-macros.md:16-25

## rr-11
Answer: C string literals are accepted only in the 2021 edition or later. In earlier editions, `c"hello"` is lexed as the identifier `c` followed by the string `"hello"`, so the old crate is probably on an earlier edition. (The same applies to raw `cr""` literals.) A character above U+007F, such as é, is allowed and is replaced by the bytes of its UTF-8 encoding. For example, `c"æ"` is the same as `c"\xC3\xA6"`.
Sources: tokens.md:381-396, tokens.md:416-421

## rr-12
Answer: On ARM (Thumb1), the `reg` class gives `r0` to `r7` (LLVM constraint `r`). On ARM, the frame pointer is either `r7` or `r11` depending on the target, and the frame pointer cannot be used as an input or output. So `r7` may be unusable on your target. (`r6` is also reserved on ARM as LLVM's base pointer.) The compiler can still pick reserved registers for `reg` operands in some cases.
Sources: inline-assembly.md:593-615, inline-assembly.md:854-890

## rr-13
Answer: For a macro, yes: it is an ambiguity error (E0659). Names in imports and macro invocations may not be resolved through a glob import when another candidate exists in an outer scope. For a constant, no: these ambiguity errors only apply during expansion-time resolution. The constant is resolved later, during primary resolution, to the closest candidate, which here is the glob import in the inner block (`AMBIG == 1` in the example).
Sources: names/name-resolution.md:229-326

## rr-14
Answer: It is a compile error. A variant with no value gets one more than the previous variant's discriminant. Here that would be 256, which overflows `u8`. Leaving the discriminant unspecified when the previous one is already the maximum for its size is an error.
Sources: items/enumerations.md:180-230

## rr-15
Answer: NOT DOCUMENTED. The documents do not describe tail-call guarantees; they only list a WebAssembly `tail-call` target feature and say that the Reference does not specify which optimizations are allowed.
Sources: attributes/codegen.md:885-890, introduction.md:36-40

## rr-16
Answer: Not as a whole. In `let Person { name, ref age } = person;`, `name` is moved out and `age` is borrowed. Using `person` as a whole, or `person.name`, is then an error because of the partial move.
Sources: patterns.md:345-359

## rr-17
Answer: `main` must take no arguments and its return type must implement the `Termination` trait. Examples include `()`, `!`, `impl Termination` and `Result<T, E>` where `T: Termination` and `E: Debug`. It must not declare trait or lifetime bounds and must not have where clauses.
Sources: crates-and-source-files.md:54-74, special-types-and-traits.md:153-155, attributes/testing.md:30-42

## rr-18
Answer: In general, prefer constants. Use a static only if one of these is true: you store a large amount of data, you need the single-address property of statics, or you need interior mutability. Constants are inlined wherever they are used, and references to the same constant may not point to the same address. All references to a static point to the same allocation.
Sources: items/static-items.md:134-138, items/constant-items.md:10-14, items/static-items.md:10-12

## rr-19
Answer: No. An async block acts like a function boundary. `?` (and `return`) affect the future's output, so an error becomes the future's result rather than reaching the enclosing function. `break` and `continue` cannot branch out of an async block: using them gives error E0267.
Sources: expressions/block-expr.md:198-215

## rr-20
Answer: NOT DOCUMENTED. The documents mention `HashMap` only in import examples and as a data structure whose keys must not be modified while stored; they say nothing about iteration order.
Sources: items/use-declarations.md:41-62, behavior-not-considered-unsafe.md:26-28

## rr-21
Answer: No. `no_std` only stops `std` from being linked automatically and switches the prelude to `core`. It does not prevent the standard library from being linked: `extern crate std` is still valid in your crate or any dependency and will link `std` into the program.
Sources: names/preludes.md:78-108

## rr-22
Answer: No. `export_name` is an unsafe attribute because the custom symbol may collide with another symbol, leading to undefined behavior. But before the 2024 edition it may be used without the `unsafe` qualification, so in 2021 it is not required.
Sources: abi.md:172-183

## rr-23
Answer: Put `#[no_link]` on the `extern crate` declaration (for example `#[no_link] extern crate other_crate;`). This prevents linking the crate and is meant for cases where only its macros are needed. It may only be applied to an `extern crate` declaration. In other positions, `rustc` ignores it and lints against it, and this may become an error in the future. Only the first use on a declaration has effect.
Sources: items/extern-crates.md:64-95

## rr-24
Answer: No. Every closure implements `FnOnce`, but which call traits it implements depends on what it does with captured values, not how it captures them. A `move` closure can still implement `FnMut` (if it does not move out of its captures) or `Fn` (if it also does not mutate them).
Sources: types/closure.md:634-645

## rr-25
Answer: Yes, as long as none of its variants is itself marked `#[non_exhaustive]`. A non-exhaustive enum can be cast with `as`. If the enum contains even one non-exhaustive variant, an `as` cast is an error when the enum is defined in another crate. Inside the defining crate, `non_exhaustive` has no effect.
Sources: attributes/type_system.md:170-203, attributes/type_system.md:8-22
