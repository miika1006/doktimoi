## rr-01
Answer: No, not for LLVM optimizations. With `rustc`, `-C opt-level=0` (the default) turns off LLVM optimizations for the whole crate, and `optimize(speed)` does not turn them back on for the function it marks. `rustc` still applies its own optimizations to that function, except inlining. In every form the attribute is only a hint, and the compiler may ignore it.
Sources: attributes/codegen.md:271-297, attributes/codegen.md:356-361

## rr-02
Answer: Write `extern "efiapi"`, the ABI used for UEFI functions. It is available only on x86 and ARM targets, both 32-bit and 64-bit.
Sources: items/external-blocks.md:446-448

## rr-03
Answer: A closure implements an auto trait such as `Send` only if the types of all its captures do. If it captures a `T` by shared reference and a `U` by value, it must be that both `&T` and `U` are `Send`. Put another way: values captured by non-unique immutable reference must be `Sync`, and values captured by move or copy must be `Send`. The standard library implements `Send` for `&T` only when `T` is `Sync`.
Sources: special-types-and-traits.md:173-177, types/closure.md:733-735

## rr-04
Answer: NOT DOCUMENTED. The documents mention `std::thread::spawn` only for panic recovery, and `move` closures as a way to spawn threads. They say nothing about thread stack size.
Sources: panic.md:115-118, types/closure.md:818-819

## rr-05
Answer: No. A struct cannot be the parent of `self`, so `type Ty = S::self;` is an error (E0223). Only modules, enumerations and traits can come before `::self`, for example `m::E::self` or `m::Tr::self`.
Sources: paths.md:244-262, items/use-declarations.md:221-240

## rr-06
Answer: If a repetition can match zero times (`*` or `?`), whatever comes after it must be able to follow whatever comes before it. The usual rules also apply:
- The contents of the repetition must be able to follow what comes before.
- What comes after must be able to follow the contents.
- A separator, if there is one, must be able to follow the contents.
- With `*` or `+`, the contents must be able to follow themselves.
Sources: macros-by-example.md:716-724

## rr-07
Answer: No. In procedural macros, negation is part of integer and float literals. But when a proc macro emits a negative literal, it is converted into two tokens: the `-` and the literal. They may be wrapped in a `Group` with implicit delimiters (`Delimiter::None`) when that is needed to keep parsing priority. In `macro_rules` tokens, `-1` is always a separate `-` operator token followed by the literal.
Sources: procedural-macros.md:336-374

## rr-08
Answer: Only when every `break` operand diverges, for example `break loop {}` or `break panic!()`. Then the `loop` itself diverges. If even one break operand does not diverge, the loop does not diverge, and its type is the least upper bound of the break operands. For example, a loop with `break 123i32` has type `i32`, not `!`. A `loop` with no `break` at all diverges and has type `!`.
Sources: expressions/loop-expr.md:401-447, expressions/loop-expr.md:33-49

## rr-09
Answer: No. `use` paths cannot import associated items, and an associated constant is an associated item. Enum variants can be imported.
Sources: items/use-declarations.md:91-107, items/traits.md:21-25

## rr-10
Answer: NOT DOCUMENTED. The documents only mention `Cargo.toml` for crate-name hyphen handling and the `proc-macro` key. They do not describe declaring a minimum supported Rust version.
Sources: items/extern-crates.md:42-53, procedural-macros.md:13-22, introduction.md:8-16

## rr-11
Answer: C string literals are accepted only in the 2021 edition or later. In earlier editions, `c"hello"` is lexed as the separate tokens `c` and `""`. A Unicode character above U+007F, such as é, is allowed and is replaced by the bytes of its UTF-8 encoding. For example, `c"æ"` equals `c"\xC3\xA6"`.
Sources: tokens.md:381-396, expressions/literal-expr.md:320-324

## rr-12
Answer: On ARM (Thumb1), the `reg` class covers `r0` to `r7`, with LLVM constraint code `r`. On ARM the frame pointer is `r7` or `r11` depending on the target, and the frame pointer cannot be used as an input or output. `r6` also cannot be used as an operand, because LLVM uses it internally as a base pointer. LLVM may still allocate reserved registers for `reg` operands, so assembly that uses them should be careful.
Sources: inline-assembly.md:593-640, inline-assembly.md:854-861, inline-assembly.md:886-887

## rr-13
Answer:
- **Macro:** yes, it is a compile error (E0659, "ambiguous"). Names in imports and macro invocations may not be resolved through a glob import when another candidate exists in an outer scope.
- **Constant:** no error. These ambiguity errors apply only to expansion-time resolution. Later resolution picks the closest candidate, so the inner glob wins (in the example, `AMBIG == 1`).
Sources: names/name-resolution.md:229-230, names/name-resolution.md:284-327

## rr-14
Answer: It is a compile error. A variant without a value normally gets the previous discriminant plus one, but here that would be 256, which overflows `u8`. Leaving a discriminant unspecified is an error when the previous discriminant is the maximum value for the discriminant's size.
Sources: items/enumerations.md:182-195, items/enumerations.md:214-230

## rr-15
Answer: NOT DOCUMENTED. The documents give no guarantee about tail calls or stack use for recursion. They only list a `tail-call` WebAssembly target feature and describe stack rules for inline assembly.
Sources: attributes/codegen.md:885-890, inline-assembly.md:1351-1355

## rr-16
Answer: No, unless the type can be copied. Mixing move bindings and `ref` bindings in one pattern partially moves the value, and it cannot be used afterwards. For example, after `let Person { name, ref age } = person;`, using `person` or `person.name` is an error.
Sources: patterns.md:342-359

## rr-17
Answer: The return type must implement the `Termination` trait. Examples include `()`, `!` and `impl std::process::Termination`, such as returning `ExitCode::SUCCESS`. `main` must take no arguments, must not declare trait or lifetime bounds, and must not have where clauses.
Sources: crates-and-source-files.md:54-74, special-types-and-traits.md:153-155

## rr-18
Answer: Constants should generally be preferred. Use a static only if:
- you are storing a large amount of data,
- you need the single-address property of statics, or
- you need interior mutability.
Sources: items/static-items.md:132-138

## rr-19
Answer: No. An async block acts like a function boundary. `?` and `return` affect the output of the future, not the surrounding function: an error from `?` becomes the result of the future. `break` and `continue` cannot leave an async block, so a `break` inside one is an error (E0267).
Sources: expressions/block-expr.md:198-215

## rr-20
Answer: NOT DOCUMENTED. The documents mention `HashMap` only in `use` examples and in the rule that changing keys against its constraints is a logic error. They do not describe iteration order.
Sources: items/use-declarations.md:41-60, behavior-not-considered-unsafe.md:28-30

## rr-21
Answer: No. `no_std` only stops `std` from being linked automatically and switches the prelude to `core`. It does not prevent the standard library from being linked: writing `extern crate std` in the crate or in any dependency still links `std` into the program.
Sources: names/preludes.md:78-96

## rr-22
Answer: No. Before the 2024 edition, `export_name` may be used without the `unsafe` qualification, so 2021 allows plain `#[export_name = "..."]`. The attribute is still unsafe in nature, because the custom symbol may collide with another symbol and cause undefined behavior. The documented form is `#[unsafe(export_name = "...")]`.
Sources: abi.md:159-184, attributes.md:65-73

## rr-23
Answer: Put `#[no_link]` on the `extern crate` declaration, for example `#[no_link] extern crate other_crate;`. It may only be applied to an `extern crate` declaration. `rustc` ignores it anywhere else but lints against it, and that may become an error in the future. Only the first `no_link` on a declaration has effect.
Sources: items/extern-crates.md:64-93

## rr-24
Answer: No. Every closure implements `FnOnce`, but which call traits it implements depends on what it does with the captured values, not how it captures them. A `move` closure can still implement `Fn` or `FnMut` if it does not move out of, or mutate, its captures.
Sources: types/closure.md:634-645

## rr-25
Answer: Yes, as long as the enum has no non-exhaustive variants: an enum that is only `#[non_exhaustive]` itself can be cast. If any variant is marked `#[non_exhaustive]`, casting with `as` from another crate is an error. Inside the defining crate, `non_exhaustive` has no effect.
Sources: attributes/type_system.md:172-203, attributes/type_system.md:20-22
