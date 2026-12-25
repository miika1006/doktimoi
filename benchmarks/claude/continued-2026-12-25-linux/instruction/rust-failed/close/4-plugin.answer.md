## rr-01
Answer: No, not at the default level. In `rustc`, `-C opt-level=0` is the default and turns off LLVM optimizations for the whole crate. `optimize(speed)` and `optimize(size)` do not turn them back on for the function that carries the attribute. `rustc` still applies its own optimizations to that function, except inlining. In every form the attribute is only a hint, and the compiler may ignore it.
Sources: attributes/codegen.md:271-297, attributes/codegen.md:353-361

## rr-02
Answer: Write `extern "efiapi"`. It is the ABI for UEFI functions. It is only available on x86 and ARM targets, both 32-bit and 64-bit.
Sources: items/external-blocks.md:446-448

## rr-03
Answer: A closure implements an auto trait such as `Send` only if both `&T` and `U` implement it, where `T` is captured by shared reference and `U` by value. Because the standard library implements `Send` for `&T` only when `T: Sync`, the value captured by reference must be `Sync` and the value captured by move must be `Send`.
Sources: special-types-and-traits.md:173-177, types/closure.md:733-735

## rr-04
Answer: NOT DOCUMENTED. The documents mention `std::thread::spawn` only in connection with panic recovery and say nothing about thread stack size.
Sources: panic.md:106-118, items/static-items.md:2-42

## rr-05
Answer: No. Only modules, enumerations and traits can come before `self`. `type Ty = S::self;` for a struct `S` is an error (E0223), while `m::E::self` works for an enum. In `use` declarations too, the path before `self` must resolve to a module, enum or trait.
Sources: paths.md:244-262, items/use-declarations.md:221-242

## rr-06
Answer: The rules apply to every possible number of expansions. If the repetition can match zero times (`*` or `?`), the token after it must be able to follow whatever comes before the repetition. The token after it must also be able to follow the repetition's contents, and the contents must be able to follow what comes before. Which tokens may follow a fragment depends on the fragment specifier. For example, `expr`/`stmt` may be followed only by `=>`, `,` or `;`; `pat` only by `=>`, `,`, `=`, `if` or `in`; `path`/`ty` only by a listed set of tokens.
Sources: macros-by-example.md:700-722

## rr-07
Answer: No. Inside a procedural macro, negation such as `-1` can be part of an integer or float literal. When the macro emits a negative literal, it is converted into two tokens: the `-` and the literal. They may be wrapped in a group with no visible delimiters (`Delimiter::None`) when that is needed to keep parsing priorities. In `macro_rules`, `-1` is never one literal token either; the `-` is a separate operator token.
Sources: procedural-macros.md:338-375

## rr-08
Answer: Only when every `break` operand diverges. If any `break` operand does not diverge, the loop does not diverge, and its type is the least upper bound of the break operands. For example, `break 123i32` makes the loop `i32`, so it fails where `!` is expected. A `loop` with no `break` at all always diverges and has type `!`.
Sources: expressions/loop-expr.md:401-447, expressions/loop-expr.md:33-49

## rr-09
Answer: No. `use` paths can import enum variants, but they cannot import associated items, which include a trait's associated constants. They also cannot import generic parameters, local variables, paths with `Self`, or tool attributes.
Sources: items/use-declarations.md:91-104, items/associated-items.md:406-415

## rr-10
Answer: NOT DOCUMENTED. The documents only say that Rust releases a new version every six weeks and that versioned copies of the Reference exist; they do not say how a crate declares the oldest Rust version it supports.
Sources: introduction.md:10-16

## rr-11
Answer: C string literals are only accepted in the 2021 edition or later. In earlier editions, `c"hello"` is lexed as two tokens, `c` and `""`. Characters above U+007F, such as `é`, are allowed and are replaced with the bytes of their UTF-8 encoding. The same rule makes `c"æ"`, `c"\u{00E6}"` and `c"\xC3\xA6"` equivalent.
Sources: tokens.md:381-396, expressions/literal-expr.md:320-324

## rr-12
Answer: On ARM Thumb1, the `reg` class gives `r0`–`r7`. On ARM the frame pointer is `r7` or `r11`, depending on the target, and it cannot be used as an input or output operand. On Thumb1 that means `r7` if the target uses it as the frame pointer. Separately, `r6` is used internally by LLVM as a base pointer and is also listed as unsupported for operands.
Sources: inline-assembly.md:614-615, inline-assembly.md:851-860

## rr-13
Answer: For a macro, yes: it is an ambiguity error. Names in imports and macro invocations may not be resolved through a glob import when another candidate exists in an outer scope.

For a constant, the documents give no direct answer. That restriction covers only imports and macro invocations. The general rule is that a `use` name from an outer scope is shadowed by an inner-scope candidate with the same name, unless the ambiguity rules forbid it. My inference from these two rules: if the constant is used in ordinary code rather than in an import or macro invocation, the inner glob shadows the outer import and there is no error. I did not find this case stated explicitly.
Sources: names/name-resolution.md:112-113, names/name-resolution.md:150-153, names/name-resolution.md:229-284

## rr-14
Answer: It is a compile error. A variant without a value would get 256, which overflows `u8`. Leaving the discriminant unspecified is an error when the previous discriminant is the maximum value for the discriminant's size.
Sources: items/enumerations.md:214-230

## rr-15
Answer: NOT DOCUMENTED. The documents do not say that tail calls are guaranteed not to grow the stack. The only "tail-call" mention is a WebAssembly `target_feature` entry, and the Reference says it does not specify which optimizations are allowed or disallowed.
Sources: attributes/codegen.md:890, introduction.md:36-40

## rr-16
Answer: No, unless the type can be copied. Mixing move bindings and reference bindings in one pattern is allowed, but it partially moves the value, and the value cannot be used afterwards. In the example `let Person { name, ref age } = person;`, using `person` as a whole or `person.name` is an error. The rule applies only to types that cannot be copied.
Sources: patterns.md:342-359

## rr-17
Answer: `main` must take no arguments, and its return type must implement the `Termination` trait. The examples are `()`, `!` and `impl Termination`. It must not declare trait or lifetime bounds and must not have `where` clauses.
Sources: crates-and-source-files.md:54-74, special-types-and-traits.md:151-153

## rr-18
Answer: In general, prefer constants. Use a static only if at least one of these is true:
- Large amounts of data are being stored.
- You need the single-address property of statics.
- You need interior mutability.
Sources: items/static-items.md:132-138

## rr-19
Answer: No. An async block acts as a function boundary, like a closure. `?` and `return` affect the output of the future, not the enclosing function, so an error from `?` becomes the future's result. You cannot use `break` or `continue` to leave an async block; `break` inside one is error E0267.
Sources: expressions/block-expr.md:196-215

## rr-20
Answer: NOT DOCUMENTED. The documents mention `HashMap` only in examples and in a note about key-modification constraints; they do not say anything about iteration order.
Sources: items/use-declarations.md:41-62, behavior-not-considered-unsafe.md:28-30

## rr-21
Answer: No. `no_std` only stops `std` from being linked automatically and switches the prelude to `core`. Writing `extern crate std` is still valid, in the crate itself or in any dependency, and that links `std` into the program.
Sources: names/preludes.md:78-96

## rr-22
Answer: No. Before the 2024 edition, `export_name` may be used without the `unsafe` qualification, so in 2021 you can write `#[export_name = "..."]`. The attribute is still unsafe in nature, because a custom symbol name can collide with another symbol and cause undefined behavior. From the 2024 edition on, you write `#[unsafe(export_name = "...")]`.
Sources: abi.md:161-183

## rr-23
Answer: Put `#[no_link]` on the `extern crate` declaration, for example `#[no_link] extern crate other_crate;`. It may only be applied to an `extern crate` declaration. In other positions `rustc` ignores it and gives a lint warning, and this may become an error in the future. Only the first `no_link` on a declaration has any effect.
Sources: items/extern-crates.md:64-95

## rr-24
Answer: No. Every closure implements `FnOnce`, but `move` closures can still implement `Fn` or `FnMut`. The traits depend on what the closure does with the captured values, not on how it captures them. A closure that does not move out of its captures is `FnMut`; if it also does not mutate them, it is `Fn`.
Sources: types/closure.md:634-645

## rr-25
Answer: Yes, as long as none of its variants is also marked `#[non_exhaustive]`. A `#[non_exhaustive]` enum can be cast with `as`. If the enum contains even one non-exhaustive variant, casting it from another crate is an error. Inside the defining crate, `non_exhaustive` has no effect.
Sources: attributes/type_system.md:20-22, attributes/type_system.md:170-200
