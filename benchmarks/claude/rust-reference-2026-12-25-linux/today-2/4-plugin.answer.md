## rr-01
Answer: For `rustc`, no LLVM optimization happens. `-C opt-level=0` is the default, and it turns off LLVM optimizations for the whole crate. `optimize(speed)` and `optimize(size)` do not turn them back on for the function that carries the attribute. `rustc` still applies its own optimizations to that function, except inlining.
Sources: attributes/codegen.md:288-297

## rr-02
Answer: Write `extern "efiapi"` (declared as `unsafe extern "efiapi"` in an external block). It is the ABI for UEFI functions. It is only available on x86 and ARM targets, both 32-bit and 64-bit.
Sources: items/external-blocks.md:446-448

## rr-03
Answer: Closures get auto traits such as `Send` only if the types of all their captures have them. A closure that captures a `T` by shared reference and a `U` by value is `Send` only if both `&T` and `U` are `Send`. The standard library implements `Send` for `&T` only when `T` is `Sync`, so in practice `T` must be `Sync` and `U` must be `Send`.
Sources: special-types-and-traits.md:173-177

## rr-04
Answer: NOT DOCUMENTED. The documents mention `std::thread::spawn` only for how it recovers from panics, and say nothing about the stack size of a thread or how to change it.
Sources: panic.md:115-118; types/closure.md:818-819

## rr-05
Answer: No. When `self` is the last segment of a path, the segment before it must resolve to a module, an enumeration or a trait. `S::self` on a struct is an error (E0223, "Structs cannot be parents of `self`"). `m::E::self` on an enum is fine.
Sources: paths.md:237-265

## rr-06
Answer: If a repetition can match zero times (`*` or `?`), whatever comes after it must be able to follow whatever comes before it. The token after it must also be able to follow the contents of the repetition. If the repetition has a separator, that separator must be able to follow the contents too. Each fragment specifier also has its own follow-set limits; for example, `expr` and `stmt` may only be followed by `=>`, `,` or `;`. The full details are in the formal specification appendix.
Sources: macros-by-example.md:694-695, 719-724; macro-ambiguity.md:8-39

## rr-07
Answer: It depends on the receiver. In procedural macro token trees, negation such as `-1` can be part of an integer or floating-point literal, so it can be one token. In `macro_rules` token trees, negation is never part of the literal. There `-1` is a separate `-` operator token followed by `1`.
Sources: procedural-macros.md:336-355

## rr-08
Answer: A `loop` with `break` expressions diverges, and so can have type `!`, only if every `break` operand diverges (for example `break panic!()` or `break loop {}`). If any `break` operand does not diverge, the loop does not diverge. Its type is then the least upper bound of the break operands, for example `i32`, and using it as `!` is an error.
Sources: expressions/loop-expr.md:401-447

## rr-09
Answer: No. `use` paths cannot import associated items, which includes a trait's associated constants. They also cannot import generic parameters, local variables, paths with `Self`, or tool attributes. Enum variants, by contrast, are explicitly allowed (but not through a type alias).
Sources: items/use-declarations.md:93-105, 458-470

## rr-10
Answer: NOT DOCUMENTED. The documents only say that Rust has a new release every six weeks and that versioned copies of the reference exist; they do not say how a crate declares the oldest Rust version it supports.
Sources: introduction.md:10-16; types/numeric.md:5-29

## rr-11
Answer: C string literals are only accepted in the 2021 edition or later. In earlier editions, `c"hello"` is lexed as the identifier `c` followed by the string `"hello"`, so it does not compile. A C string may contain Unicode characters above U+007F. Such a character, like `é`, is replaced with the bytes of its UTF-8 encoding (just as `c"æ"` equals `c"\xC3\xA6"`).
Sources: tokens.md:381-396

## rr-12
Answer: On ARM Thumb1, the `reg` class covers `r[0-7]` (LLVM constraint `r`). On ARM the frame pointer is `r7` or `r11`, depending on the target, and it cannot be used as an input or output operand. The frame and base pointer registers are reserved for LLVM. You cannot name them explicitly, but LLVM may sometimes allocate one for a `reg` operand.
Sources: inline-assembly.md:615-616, 854-858, 878-888

## rr-13
Answer: For a macro, yes: it is ambiguity error E0659. The documents' example is a glob import in an inner block plus an outer `use` of the same name, followed by `ambig!()`. For a constant, no: these ambiguity errors only apply to expansion-time resolution. During later resolution, several candidates are not an error, and the glob in the closest scope wins (`AMBIG == 1` in the example). The exception is when a path segment is resolved through the glob at expansion time, such as `use ambig::Name`; that is also an error.
Sources: names/name-resolution.md:264-326

## rr-14
Answer: It does not compile. If a variant has no discriminant and the previous one already has the largest value for the discriminant's size, that is an error. With `repr(u8)`, `Max = 255` followed by `MaxPlusOne` would need 256, which overflows the enum.
Sources: items/enumerations.md:196-230

## rr-15
Answer: NOT DOCUMENTED. The documents only mention a `tail-call` target feature for WebAssembly and the `recursion_limit` attribute (default 128 in `rustc`); nothing guarantees that a call in tail position won't use more stack.
Sources: attributes/codegen.md:890; attributes/limits.md:8-45

## rr-16
Answer: No, unless the type can be copied. Mixing move bindings and `ref` bindings in one pattern partly moves the value out, and the value cannot be used afterwards.
Sources: patterns.md:342-343

## rr-17
Answer: The return type of `main` must implement the `Termination` trait. `main` must take no arguments. It must not declare any trait or lifetime bounds and must not have `where` clauses.
Sources: crates-and-source-files.md:56-60; special-types-and-traits.md:153

## rr-18
Answer: Constants should generally be preferred. Choose a static only when you are storing large amounts of data, when you need the single-address property of statics (all references point to the same allocation), or when you need interior mutability.
Sources: items/static-items.md:134-138, 12-13

## rr-19
Answer: No. Async blocks act like a function boundary. `?` and `return` affect the output of the future, so an error from `?` becomes the future's result and does not reach the enclosing function. `break` and `continue` cannot leave an async block; `break` inside one is error E0267.
Sources: expressions/block-expr.md:198-215

## rr-20
Answer: NOT DOCUMENTED. The documents mention `HashMap` only in `use` examples and in the logic-errors section about changing keys while they are in the map; they say nothing about iteration order.
Sources: items/use-declarations.md:41-62; behavior-not-considered-unsafe.md:24-28

## rr-21
Answer: No. `no_std` does not stop the standard library from being linked. Writing `extern crate std` is still valid in the crate or in any of its dependencies, and doing so makes the compiler link `std`. `no_std` switches the prelude to `core` instead of `std`.
Sources: names/preludes.md:92-96, 107-108

## rr-22
Answer: No. Before the 2024 edition, `export_name` may be used without the `unsafe` qualification, so plain `#[export_name = "..."]` works in 2021. The attribute is still unsafe in nature, because a custom symbol name may collide with another symbol and cause undefined behavior. In 2024 and later you write `#[unsafe(export_name = "...")]`.
Sources: abi.md:159-182

## rr-23
Answer: Put `#[no_link]` on the `extern crate` item, for example `#[no_link] extern crate other_crate;`. The documents note this is useful when only a crate's macros are needed. It may only be applied to an `extern crate` declaration. In other positions, `rustc` ignores it and emits a lint, and this may become an error in the future.
Sources: items/extern-crates.md:64-90

## rr-24
Answer: No. All closures implement `FnOnce`. A closure that does not move out of its captured variables also implements `FnMut`, and one that neither mutates nor moves out of them also implements `Fn`. `move` closures may still implement `Fn` or `FnMut`, because the traits depend on what the closure does with captured values, not on how it captures them.
Sources: types/closure.md:634-645

## rr-25
Answer: Only if no variant is non-exhaustive. `#[non_exhaustive]` on the enum alone does not block `as` casts. If any single variant is marked `#[non_exhaustive]`, casting it with `as` from another crate is an error.
Sources: attributes/type_system.md:172-201