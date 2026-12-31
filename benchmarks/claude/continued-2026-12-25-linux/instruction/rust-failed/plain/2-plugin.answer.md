I answered all 25 from the documentation. Four are not documented: rr-04, rr-10, rr-15 and rr-20. The constant half of rr-13 is my inference from the general shadowing rule, and I've marked it that way.

## rr-01
Answer: Not in the sense you probably mean. With `rustc`, `-C opt-level=0` (the default) turns off LLVM optimizations for the whole crate, and `#[optimize(speed)]` does not turn them back on for that function. `rustc` still applies its own optimizations to it, except inlining. The attribute is only a hint in every form, and the compiler may ignore it.
Sources: attributes/codegen.md:288-291, attributes/codegen.md:356-361

## rr-02
Answer: Write `extern "efiapi"`, the ABI used for UEFI functions. It is only available on x86 and ARM targets, both 32-bit and 64-bit.
Sources: items/external-blocks.md:446-448

## rr-03
Answer: The closure is `Send` only if both `&T` and `U` are `Send`. `T` is the type you capture by shared reference and `U` is the type you capture by value. The standard library implements `Send` for `&T` only when `T: Sync`. So in practice the value you borrow must be `Sync`, and the value you move in must be `Send`.
Sources: special-types-and-traits.md:173-177, types/closure.md:733-735

## rr-04
Answer: NOT DOCUMENTED. The reference never mentions thread stack sizes; on stacks it only covers stack rules for inline assembly.
Sources: inline-assembly.md:1351-1355, items/static-items.md:4-42

## rr-05
Answer: No. Enumerations, modules and traits can be the parent of `self` (for example `type Ty = m::E::self;`), but structs cannot. `type Ty = S::self;` is an error (E0223).
Sources: paths.md:244-262

## rr-06
Answer: Because the repetition can match zero times (`*` or `?`), the token after it must be able to follow whatever comes before the repetition. It must also be able to follow the contents of the repetition. The follow-set rules apply to every possible number of expansions, separators included.
Sources: macros-by-example.md:716-722

## rr-07
Answer: No. Inside a procedural macro, negation is allowed as part of an integer or float literal. But when a proc macro emits a negative literal, it is turned into two tokens (`-` and the literal). These may be wrapped in a group with invisible delimiters (`Delimiter::None`) where that is needed to keep parsing priority. In `macro_rules` token trees, negation is never part of the literal.
Sources: procedural-macros.md:338-375

## rr-08
Answer: Only when every `break` operand diverges itself, for example `break loop {}` or `break panic!()`. If even one break operand does not diverge, the loop does not diverge, and its type is the least upper bound of the break operands, such as `i32`. A loop with no `break` at all always diverges and has type `!`.
Sources: expressions/loop-expr.md:401-447, expressions/loop-expr.md:44-45 (seen in search output)

## rr-09
Answer: No. `use` paths cannot import associated items, which include a trait's associated constants. They also cannot import generic parameters, local variables, paths with `Self`, or tool attributes. Enum variants can be imported, but not through a type alias.
Sources: items/use-declarations.md:91-104, items/use-declarations.md:458-470

## rr-10
Answer: NOT DOCUMENTED. The reference only describes the release schedule (a new release every six weeks) and where to find older versions of the book.
Sources: introduction.md:10-16

## rr-11
Answer: C string literals are only accepted in the 2021 edition or later. In earlier editions, `c"hello"` is lexed as the two tokens `c` and `"hello"`. A character above U+007F, such as é, is allowed, and it is replaced by the bytes of its UTF-8 encoding. A C string has no defined encoding.
Sources: tokens.md:381-396

## rr-12
Answer: On Thumb1, the `reg` class covers `r0` to `r7` (LLVM constraint `r`). You cannot use the frame pointer as an input or output operand. On ARM the frame pointer is `r7` or `r11` depending on the target, so on such a target `r7` is unavailable. The table also lists `r6` as unsupported on ARM, because LLVM uses it internally as a base pointer.
Sources: inline-assembly.md:614-615, inline-assembly.md:850-876

## rr-13
Answer: For a macro, yes, it is an error. Names in imports and macro invocations may not be resolved through a glob import when another candidate exists in an outer scope; the result is an ambiguity error (E0659). For a constant, that rule does not apply, because it only covers imports and macro invocations. Under the general rule, names imported with `use` in an outer scope are shadowed by inner-scope candidates, so the inner glob's constant would be used without an error (my inference).
Sources: names/name-resolution.md:112-113, names/name-resolution.md:229-284

## rr-14
Answer: It is a compile error. The next variant would get 256, which overflows `u8`. Leaving a discriminant unspecified is an error when the previous one is the maximum value for the discriminant's size.
Sources: items/enumerations.md:214-230

## rr-15
Answer: NOT DOCUMENTED. The only mention of tail calls is the WebAssembly `tail-call` target feature, and nothing guarantees that a recursive call won't use more stack.
Sources: attributes/codegen.md:890, inline-assembly.md:1351-1355

## rr-16
Answer: No, unless the type is `Copy`. Mixing move and reference bindings in one pattern partially moves the struct. After that you cannot use it as a whole or use the moved field. For example, after `let Person { name, ref age } = person;`, both `person` and `person.name` are errors.
Sources: patterns.md:342-359

## rr-17
Answer: The return type must implement `Termination`, for example `()`, `!`, or `impl Termination` such as `ExitCode`. `main` must take no arguments and may not declare trait or lifetime bounds or where clauses.
Sources: crates-and-source-files.md:54-74, special-types-and-traits.md:153

## rr-18
Answer: Constants should generally be preferred. Choose a static only when you store a large amount of data, need the single-address property of statics, or need interior mutability.
Sources: items/static-items.md:132-138

## rr-19
Answer: No to both. An async block acts like a function boundary, so `?` (and `return`) affect the future's output, not the enclosing function. `break` and `continue` cannot branch out of an async block; it is error E0267.
Sources: expressions/block-expr.md:198-215

## rr-20
Answer: NOT DOCUMENTED. The reference mentions `HashMap` only in import examples and in the logic-error rule about modifying keys while they are in the map.
Sources: items/use-declarations.md:41-62, behavior-not-considered-unsafe.md:28-30

## rr-21
Answer: No. `no_std` only stops `std` from being linked automatically and makes the prelude use `core`. `std` is still linked if the crate or any of its dependencies writes `extern crate std`.
Sources: names/preludes.md:78-96

## rr-22
Answer: No. `export_name` is an unsafe attribute (written `#[unsafe(export_name = "...")]`), but before the 2024 edition you may use it without the `unsafe` qualifier.
Sources: abi.md:161-183

## rr-23
Answer: Put `#[no_link]` on the `extern crate` declaration, for example `#[no_link] extern crate other_crate;`. It may only be applied to an `extern crate` declaration. In other positions `rustc` ignores it but warns about it, and this may become an error in the future. Only the first use on a declaration has effect.
Sources: items/extern-crates.md:64-95

## rr-24
Answer: No. Every closure implements `FnOnce`, but a `move` closure can still implement `FnMut` or `Fn`. The traits depend on what the closure does with its captured values, not on how it captures them. If it doesn't move out of its captures it is `FnMut`, and if it also doesn't mutate them it is `Fn`.
Sources: types/closure.md:634-645

## rr-25
Answer: Yes, as long as none of its variants is itself marked `#[non_exhaustive]`. If even one variant is, casting with `as` from another crate is an error. Inside the defining crate, `non_exhaustive` has no effect.
Sources: attributes/type_system.md:170-200, attributes/type_system.md:21-22
