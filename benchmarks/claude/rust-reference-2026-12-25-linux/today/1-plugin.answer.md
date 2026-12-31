## rr-01
Answer: Not in the way you want. With rustc, `-C opt-level=0` (the default) turns off LLVM optimizations for the whole crate, and `optimize(speed)` (or `optimize(size)`) does not turn them back on for the function that has the attribute. rustc still applies its own optimizations to that function, except inlining. The attribute only suggests an optimization goal.
Sources: attributes/codegen.md:288-297; attributes.md:258

## rr-02
Answer: Write `extern "efiapi"` (listed as `unsafe extern "efiapi"` for external blocks). It is the ABI used for UEFI functions and is only available on x86 and ARM targets, both 32-bit and 64-bit.
Sources: items/external-blocks.md:446-448

## rr-03
Answer: Closures implement auto traits such as `Send` only if the types of all their captures do. A closure that captures a `T` by shared reference and a `U` by value is `Send` only if both `&T` and `U` are `Send`. Because the standard library implements `Send` for `&T` only when `T: Sync`, in practice `T` must be `Sync` and `U` must be `Send`.
Sources: special-types-and-traits.md:156-177

## rr-04
Answer: NOT DOCUMENTED. The documents mention `std::thread::spawn` only in connection with panic recovery and say nothing about thread stack size.
Sources: panic.md:115-118; inline-assembly.md:1441-1446

## rr-05
Answer: No. When `self` is the last segment of a path, the path before it must resolve to a module, an enumeration or a trait. `type Ty = m::E::self;` is fine for an enum, but `S::self` for a struct is an error (E0223).
Sources: paths.md:233-260

## rr-06
Answer: If the repetition can match zero times (`*` or `?`), whatever comes after it must be able to follow whatever comes before it. On top of that, the usual rules apply. Any token that follows a nonterminal matched by a metavariable must be one that is allowed after that kind of fragment. If the repetition has a separator, the separator must be able to follow the contents of the repetition.
Sources: macros-by-example.md:684-724

## rr-07
Answer: No. Negative literals emitted from a proc macro are converted into two tokens, the `-` and the literal. If needed to preserve parsing priority, they may be wrapped in a group with implicit delimiters (`Delimiter::None`). In `macro_rules` token trees, negation is likewise never part of the literal token; it is a separate operator token.
Sources: procedural-macros.md:336-345; procedural-macros.md:358-375

## rr-08
Answer: A `loop` with `break` expressions diverges (so its type can be `!`) only if all of its `break` operands diverge, for example `break loop {}` or `break panic!()`. If any break operand does not diverge, the loop does not diverge. Its type is then the least upper bound of the break operands, such as `i32`. A `loop` with no `break` at all always diverges and has type `!`.
Sources: expressions/loop-expr.md:384-447; expressions/loop-expr.md:35-49

## rr-09
Answer: No. `use` paths cannot import associated items, and the same rule also excludes generic parameters, local variables, paths with `Self` and tool attributes. Enum variants can be imported, but not through a type alias.
Sources: items/use-declarations.md:103-104; items/use-declarations.md:458-470

## rr-10
Answer: NOT DOCUMENTED. The documents only say that Rust releases every six weeks and that older versions of the reference are at versioned URLs; they say nothing about declaring a minimum supported Rust version.
Sources: introduction.md:10-16

## rr-11
Answer: C string literals are only accepted in the 2021 edition or later. In earlier editions `c""` is lexed as `c ""`, so `c"hello"` fails in an older-edition crate. A C string has no defined encoding, but the literal may contain Unicode characters above U+007F. Such a character, for example é, is replaced by the bytes of its UTF-8 representation.
Sources: tokens.md:381-396

## rr-12
Answer: On ARM Thumb1, the `reg` class covers `r0` to `r7` (LLVM constraint `r`). Of these you cannot name `r7` as an operand when it is the frame pointer. On ARM the frame pointer is `r7` or `r11` depending on the target, and it cannot be used as an input or output. The table also lists `r6` as unsupported on ARM, because LLVM uses it internally as a base pointer.
Sources: inline-assembly.md:614-615; inline-assembly.md:856-859

## rr-13
Answer: For a macro, yes: an expansion-time ambiguity error (E0659). The example has an outer `use m::f as ambig;` and an inner `use glob::*;`, and `ambig!()` is rejected as ambiguous. For a constant, no. These ambiguity errors apply only to expansion-time resolution, and later resolution picks the closest candidate. In the example, the glob-imported `AMBIG` in the inner block is used (`AMBIG == 1`).
Sources: names/name-resolution.md:284-326

## rr-14
Answer: It is a compile error. The next variant would implicitly get 256, which overflows the `u8` discriminant.
Sources: items/enumerations.md:217-230

## rr-15
Answer: NOT DOCUMENTED. The documents only mention a WebAssembly `tail-call` target feature and stack-overflow rules for inline assembly; they give no guarantee about tail calls.
Sources: attributes/codegen.md:890; inline-assembly.md:1351-1354

## rr-16
Answer: No, unless the type is `Copy`. Mixing move bindings and `ref` bindings in one pattern partially moves the value. After that, neither the struct as a whole nor the moved field can be used.
Sources: patterns.md:342-345

## rr-17
Answer: `main` must return a type that implements the `Termination` trait. It must take no arguments and may not declare trait or lifetime bounds or have where clauses.
Sources: crates-and-source-files.md:56-60; special-types-and-traits.md:153

## rr-18
Answer: Constants should generally be preferred. Use a static when you store large amounts of data, when you need the single-address property of statics, or when you need interior mutability. Constants are inlined wherever they are used, and references to the same constant may not point to the same address.
Sources: items/static-items.md:132-138; items/constant-items.md:13-14

## rr-19
Answer: No. An async block acts like a function boundary. `?` and `return` affect the output of the future, so the error becomes the future's result instead of leaving the enclosing function. `break` and `continue` cannot be used to branch out of an async block; doing so is error E0267.
Sources: expressions/block-expr.md:198-213

## rr-20
Answer: NOT DOCUMENTED. The documents only mention `HashMap` in `use` examples and as a data structure whose key constraints must not be violated; they say nothing about iteration order.
Sources: behavior-not-considered-unsafe.md:26-28; items/use-declarations.md:41-62

## rr-21
Answer: No. `no_std` does not prevent the standard library from being linked. Writing `extern crate std` in the crate or in any of its dependencies still links `std`. `no_std` switches the standard library prelude to the `core` prelude.
Sources: names/preludes.md:92-96; names/preludes.md:107-108

## rr-22
Answer: No. Before the 2024 edition, `export_name` may be used without `unsafe`. The attribute is still unsafe in nature, because a custom symbol name can collide with another symbol and cause undefined behavior. The documented form is `#[unsafe(export_name = "...")]`, which is required from 2024 on.
Sources: abi.md:159-184

## rr-23
Answer: Put `#[no_link]` (no arguments) on the `extern crate` item to prevent linking the crate. The documents note this is useful when only the crate's macros are needed. They describe it only as applying to `extern crate` items and do not say what happens on other items.
Sources: items/extern-crates.md:64-82; attributes.md:243

## rr-24
Answer: No. Every closure implements `FnOnce`, and which other call traits it implements depends on what it does with its captures, not how it captures them. A `move` closure that does not move out of its captures implements `FnMut`, and if it also does not mutate them it implements `Fn`.
Sources: types/closure.md:634-645

## rr-25
Answer: Yes, if no variant is itself marked `#[non_exhaustive]`. If the enum has even one non-exhaustive variant, an `as` cast from another crate is an error. For example, `EnumWithNonExhaustiveVariants::First as u8` fails.
Sources: attributes/type_system.md:176-203