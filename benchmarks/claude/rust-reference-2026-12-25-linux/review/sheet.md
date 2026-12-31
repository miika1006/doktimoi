# Blind review

## rust-reference rr-03

**Question:** My closure keeps one value by shared reference and another by value. What has to be true for me to send the closure to another thread?

**Reference answer:** It is Send if both &T and U are: the value captured by reference must be of a Sync type, the one captured by value of a Send type.

**Expected sources:** special-types-and-traits.md

### B-2fbf88

> Answer: `Send` is an auto trait. A closure implements an auto trait only if the types of all its captures do. A closure that captures a `T` by shared reference and a `U` by value implements the auto traits that both `&T` and `U` implement. So `&T` must be `Send`, and the standard library gives that only when `T` is `Sync`. Also, `U` must be `Send`.
> Sources: special-types-and-traits.md:158-159, 173-177

### B-097fc4

> Answer: Closures get auto traits such as `Send` only if the types of all their captures have them. A closure that captures a `T` by shared reference and a `U` by value is `Send` only if both `&T` and `U` are `Send`. The standard library implements `Send` for `&T` only when `T` is `Sync`, so in practice `T` must be `Sync` and `U` must be `Send`.
> Sources: special-types-and-traits.md:173-177

### B-11df5f

> Answer: A closure implements an auto trait such as `Send` only if the types of all its captures do. So a closure that captures a `T` by shared reference and a `U` by value is `Send` only when both `&T` and `U` are `Send`. Put another way, every value captured by a plain shared reference must be `Sync`, and every value captured by value (move or copy) must be `Send`. This is because `Send` for `&T` requires `T: Sync`.
> Sources: special-types-and-traits.md:158-177, types/closure.md:733-735

### B-648d9a

> Answer: `Send` is an auto trait. A closure implements it only if the types of all its captures do. A closure that captures `T` by shared reference and `U` by value is `Send` only if both `&T` and `U` are `Send`. Since `&T` is `Send` when `T` is `Sync`, this means `T` must be `Sync` and `U` must be `Send`.
> Sources: special-types-and-traits.md:158-159, 173-177

### B-b04a93

> Answer: A closure implements an auto trait like `Send` if the types of all its captures do. If it captures a `T` by shared reference and a `U` by value, both `&T` and `U` must be `Send`. The standard library implements `Send` for `&T` only when `T` is `Sync`, so in practice `T` must be `Sync` and `U` must be `Send`.
> Sources: special-types-and-traits.md:156-177

### B-cbf41a

> Answer: Closures implement auto traits such as `Send` only if the types of all their captures do. A closure that captures a `T` by shared reference and a `U` by value is `Send` only if both `&T` and `U` are `Send`. Because the standard library implements `Send` for `&T` only when `T: Sync`, in practice `T` must be `Sync` and `U` must be `Send`.
> Sources: special-types-and-traits.md:156-177

### B-44f386

> Answer: The closure is `Send` only if the shared-reference capture and the by-value capture both allow it. The value captured by shared reference (`T`) must be `Sync`, because `&T` is `Send` only when `T: Sync`. The value captured by move (`U`) must be `Send`. In general, a closure is `Send` if every value captured by non-unique immutable reference is `Sync`, and every value captured by unique immutable reference, mutable reference, copy or move is `Send`.
> Sources: special-types-and-traits.md:173-177, types/closure.md:733-735

### B-982f60

> Answer: The closure is `Send` if every value it captures by non-unique immutable (shared) reference is `Sync`, and every value it captures by unique immutable or mutable reference, copy or move is `Send`. Put generally, a closure that captures a `T` by shared reference and a `U` by value implements an auto trait only if both `&T` and `U` implement it. For `Send`, `&T` is `Send` only when `T: Sync`, so you need `T: Sync` and `U: Send`.
> Sources: types/closure.md:733-735, special-types-and-traits.md:173-177

### B-5a25c1

> Answer: Closures implement an auto trait when all their captures do. A closure that captures a `T` by shared reference and a `U` by value implements the auto traits that both `&T` and `U` implement. For `Send`, this means `T` must be `Sync` (the standard library implements `Send` for `&T` only when `T: Sync`) and `U` must be `Send`. Put generally: everything captured by non-unique immutable reference must be `Sync`, and everything captured by unique immutable or mutable reference, by copy or by move must be `Send`.
> Sources: special-types-and-traits.md:173-177, types/closure.md:733-735

### B-6d30ae

> Answer: A closure is `Send` only if every value it captures by shared (non-unique immutable) reference is `Sync`, and every value it captures by unique immutable or mutable reference, copy or move is `Send`. For a closure that captures `T` by shared reference and `U` by value, this means `T: Sync` (so `&T: Send`) and `U: Send`.
> Sources: types/closure.md:733-735, special-types-and-traits.md:173-177

## rust-reference rr-08

**Question:** When does a loop that contains break statements with values still count as never finishing, so that its type can be `!`?

**Reference answer:** Only when every break operand itself diverges; one operand that does not is enough to make the loop not diverge.

**Expected sources:** expressions/loop-expr.md

### B-0704fd

> Answer: A `loop` with `break` expressions diverges, and can have type `!`, only if all of the break operands diverge, for example `break loop {}` or `break panic!()`. If any break operand does not diverge, the loop does not diverge. Its type is then the least upper bound of the break operands, for example `i32`, which gives an "expected `!`" error.
> Sources: expressions/loop-expr.md:401-447

### B-c33c35

> Answer: A `loop` with `break` expressions diverges (so its type can be `!`) only if all of its `break` operands diverge, for example `break loop {}` or `break panic!()`. If any break operand does not diverge, the loop does not diverge. Its type is then the least upper bound of the break operands, such as `i32`. A `loop` with no `break` at all always diverges and has type `!`.
> Sources: expressions/loop-expr.md:384-447; expressions/loop-expr.md:35-49

### B-9eff28

> Answer: A `loop` with `break` expressions diverges, so it can have type `!`, only if all its `break` operands diverge (for example `break panic!()` or `break loop {}`). If any `break` operand does not diverge, the loop does not diverge. Its type is then the least upper bound of the break operands, such as `i32`, and returning it as `!` fails with E0308.
> Sources: expressions/loop-expr.md:401-447

### B-76825a

> Answer: A `loop` with `break` expressions diverges only if all of its `break` operands diverge, for example `break loop {}` or `break panic!()`. If any `break` operand does not diverge, the loop does not diverge: its type is the least upper bound of the break operands (for example `i32`, not `!`). A `loop` without any `break` always diverges and has type `!`.
> Sources: expressions/loop-expr.md:401-447, expressions/loop-expr.md:44-45

### B-8b36d1

> Answer: A `loop` with `break` expressions diverges, and so can have type `!`, only if every `break` operand diverges (for example `break panic!()` or `break loop {}`). If any `break` operand does not diverge, the loop does not diverge. Its type is then the least upper bound of the break operands, for example `i32`, and using it as `!` is an error.
> Sources: expressions/loop-expr.md:401-447

### B-6da7df

> Answer: A `loop` with `break` expressions diverges only if all of its `break` operands diverge, for example `break loop {}` or `break panic!()`. If any `break` operand does not diverge, the loop does not diverge, and its type is the least upper bound of the break operands (for example `i32`, not `!`). A `loop` with no `break` at all always diverges and has type `!`.
> Sources: expressions/loop-expr.md:401-447, expressions/loop-expr.md:33-49

### B-c7f7b8

> Answer: A `loop` with `break` expressions diverges only if all of its break operands diverge (for example `break loop {}` or `break panic!()`). If any break operand does not diverge, the loop does not diverge, and its type is the least upper bound of the break operands. For example, a loop with `break 123i32` has type `i32`, not `!`. A `loop` without any `break` always diverges and has type `!`.
> Sources: expressions/loop-expr.md:401-447, expressions/loop-expr.md:44-45

### B-499c85

> Answer: A `loop` with `break` expressions diverges only if every `break` operand diverges (for example `break panic!()` or `break loop {}`). If any operand does not diverge, the loop does not diverge. Its type is then the least upper bound of the break operands, for example `i32` rather than `!`.
> Sources: expressions/loop-expr.md:401-447

### B-423243

> Answer: A `loop` with `break` expressions diverges only if all of its break operands diverge, for example `break loop {}` or `break panic!()`. If any break operand does not diverge, the loop does not diverge. Its type is then the least upper bound of the break operands, so `break 123i32` makes the loop `i32` and you get "expected `!`".
> Sources: expressions/loop-expr.md:401-447

## rust-reference rr-09

**Question:** Can I bring a trait's associated constant into scope with a use declaration, as I can with an enum variant?

**Reference answer:** No. use can bind enum variants, but it cannot import associated items.

**Expected sources:** items/use-declarations.md

### B-931351

> Answer: No. `use` paths cannot import associated items, which include a trait's associated constants. They also cannot import generic parameters, local variables, paths with `Self` or tool attributes. Enum variants can be imported, but not through a type alias.
> Sources: items/use-declarations.md:103-104, 458-470

### B-3bf63c

> Answer: No. `use` paths cannot import associated items, generic parameters, local variables, paths with `Self`, or tool attributes.
> Sources: items/use-declarations.md:103-104

### B-583060

> Answer: No. `use` paths cannot import associated items, which include associated constants. They can import enum variants, but not through a type alias.
> Sources: items/use-declarations.md:91-104, items/use-declarations.md:458-470

### B-763f34

> Answer: No. `use` paths cannot import associated items, and associated constants are associated items. They also cannot import generic parameters, local variables, paths with `Self`, or tool attributes. Enum variants, however, can be imported.
> Sources: items/use-declarations.md:91-104, items/traits.md:24-25

### B-7138e2

> Answer: No. `use` paths can bind nameable items, enum variants, built-in types, attributes, derive macros and `macro_rules`. They cannot import associated items, which include associated constants. They also cannot import generic parameters, local variables, paths with `Self` or tool attributes.
> Sources: items/use-declarations.md:91-104

### B-8db4f1

> Answer: No. `use` paths cannot import associated items, and the same rule also excludes generic parameters, local variables, paths with `Self` and tool attributes. Enum variants can be imported, but not through a type alias.
> Sources: items/use-declarations.md:103-104; items/use-declarations.md:458-470

### B-78149d

> Answer: No. A `use` path cannot import associated items, which includes associated constants. It also cannot import generic parameters, local variables, paths with `Self`, or tool attributes. Enum variants can be imported.
> Sources: items/use-declarations.md:91-104

### B-aaca55

> Answer: No. `use` paths cannot import associated items, generic parameters, local variables, paths with `Self`, or tool attributes. Enum variants can be imported, but not through a type alias.
> Sources: items/use-declarations.md:103-104, 458-470

### B-4860f4

> Answer: No. `use` paths cannot import associated items, which includes a trait's associated constants. They also cannot import generic parameters, local variables, paths with `Self`, or tool attributes. Enum variants, by contrast, are explicitly allowed (but not through a type alias).
> Sources: items/use-declarations.md:93-105, 458-470

### B-d3b073

> Answer: No. `use` paths cannot import associated items. Enum variants can be imported, but `use m::E::C;` for an associated constant fails as an unresolved import (E0432). You can still refer to the constant in an expression, such as `m::E::C`, which is resolved during type-relative resolution.
> Sources: items/use-declarations.md:91-104, names/name-resolution.md:73-111

## rust-reference rr-16

**Question:** I take a struct apart so that one field is moved out and another is only borrowed with ref. Can I still use the struct afterwards?

**Reference answer:** Not as a whole, nor the moved field: it is partially moved. This applies only if the type cannot be copied.

**Expected sources:** patterns.md

### B-161e23

> Answer: No, if the type cannot be copied. Mixing move bindings and `ref` bindings in one pattern partially moves the value, and the value cannot be used afterwards. In the example `let Person { name, ref age } = person;`, using `person` as a whole or `person.name` is an error.
> Sources: patterns.md:342-359

### B-a88944

> Answer: No, unless the type can be copied. Mixing move bindings and `ref` bindings in one pattern is allowed, but it partially moves the value, and the value cannot be used afterwards. In the example `let Person { name, ref age } = person;`, using `person` or `person.name` afterwards is an error.
> Sources: patterns.md:342-359

### B-f0b664

> Answer: No, unless the type can be copied. Mixing move and `ref` bindings in one pattern partially moves the value, and it cannot be used as a whole afterwards.
> Sources: patterns.md:342-343

### B-1e88e8

> Answer: No, unless the type can be copied. Mixing move bindings and `ref` bindings in one pattern partly moves the value out, and the value cannot be used afterwards.
> Sources: patterns.md:342-343

### B-e5fe7f

> Answer: Not as a whole. Mixing move bindings and `ref` bindings in one pattern partially moves the value. You can no longer use the struct as a whole, or the moved field. In the example, `person` and `person.name` give errors. This only applies if the moved field's type is not `Copy`.
> Sources: patterns.md:345-358

### B-6eb568

> Answer: No, if the type is not `Copy`. Mixing move bindings and `ref` bindings in one pattern partially moves the struct, and it cannot be used afterwards. For example, after `let Person { name, ref age } = person;`, using `person` or `person.name` is an error.
> Sources: patterns.md:342-359

### B-283941

> Answer: Not as a whole. After `let Person { name, ref age } = person;`, `name` has been moved out of `person` and `age` is borrowed. Using `person` as a whole, or `person.name`, is an error because of the partial move.
> Sources: patterns.md:345-359

### B-3d7eba

> Answer: No, unless the type is `Copy`. Mixing move bindings and `ref` bindings in one pattern partially moves the value. After that, neither the struct as a whole nor the moved field can be used.
> Sources: patterns.md:342-345

### B-96dd31

> Answer: No, unless the moved field's type is `Copy`. You can mix move bindings and `ref` bindings in one pattern, but that partially moves the object, and it can't be used afterwards. This applies only if the type cannot be copied.
> Sources: patterns.md:342-343

### B-6a0c55

> Answer: No, unless the moved field's type can be copied. Mixing move bindings and `ref` bindings in one pattern partially moves the value, and it cannot be used afterwards. In `let Person { name, ref age } = person;`, using `person` as a whole or `person.name` is an error because of the partial move.
> Sources: patterns.md:343-357

## rust-reference rr-17

**Question:** What may the main function return, and may it take generic bounds?

**Reference answer:** Any type that implements Termination, for example (), !, Infallible, ExitCode, or Result<T, E> where T is Termination and E is Debug. It may not declare trait or lifetime bounds or where clauses.

**Expected sources:** crates-and-source-files.md

### B-700596

> Answer: The return type must implement the `Termination` trait; for example `()` or `!` both work. `main` must take no arguments and may not declare trait or lifetime bounds or where clauses.
> Sources: crates-and-source-files.md:56-69; special-types-and-traits.md:153

### B-6b969e

> Answer: The return type of `main` must implement the `Termination` trait. Examples are `()`, `!` and `impl std::process::Termination`. `main` must take no arguments, must not declare trait or lifetime bounds, and must not have where clauses.
> Sources: crates-and-source-files.md:54-74, special-types-and-traits.md:153

### B-0ee35f

> Answer: `main` must take no arguments, and its return type must implement the `Termination` trait. It may not declare trait or lifetime bounds and may not have `where` clauses.
> Sources: crates-and-source-files.md:56-64; special-types-and-traits.md:153

### B-bb71e0

> Answer: The return type of `main` must implement the `Termination` trait. `main` must take no arguments. It must not declare any trait or lifetime bounds and must not have `where` clauses.
> Sources: crates-and-source-files.md:56-60; special-types-and-traits.md:153

### B-654373

> Answer: `main` must take no arguments, and its return type must implement the `Termination` trait. It must not declare trait or lifetime bounds or have a `where` clause, so generic bounds are not allowed.
> Sources: crate-and-source-files.md is named crates-and-source-files.md:56-60; special-types-and-traits.md:153

### B-bbf2c7

> Answer: `main` must take no arguments, and its return type must implement the `Termination` trait. Examples are `()`, `!`, and `impl std::process::Termination` such as `ExitCode`. It must not declare trait or lifetime bounds and must not have where clauses, so generic bounds are not allowed.
> Sources: crates-and-source-files.md:54-74, special-types-and-traits.md:153

### B-0b89a4

> Answer: `main`'s return type must implement the `Termination` trait. Examples include `()`, `!` and `impl std::process::Termination` (for example returning `ExitCode::SUCCESS`). `main` must take no arguments, must not declare trait or lifetime bounds, and must not have where clauses, so no generic bounds.
> Sources: crates-and-source-files.md:54-74, special-types-and-traits.md:153

### B-514372

> Answer: The return type of `main` must implement the `Termination` trait. The examples show `()`, `!` and `impl Termination`. `main` must take no arguments and must not declare any trait or lifetime bounds or any `where` clauses.
> Sources: crates-and-source-files.md:54-74, special-types-and-traits.md:153

### B-51690c

> Answer: `main` must return a type that implements the `Termination` trait. It must take no arguments and may not declare trait or lifetime bounds or have where clauses.
> Sources: crates-and-source-files.md:56-60; special-types-and-traits.md:153

### B-30e3d7

> Answer: `main`'s return type must implement the `Termination` trait. Examples are `()`, `!` and `impl std::process::Termination`, and the documents mention `Result<T, E>` with `T: Termination` and `E: Debug`. `main` must take no arguments, must not declare any trait or lifetime bounds, and must not have any `where` clauses.
> Sources: crates-and-source-files.md:54-74, special-types-and-traits.md:153-155, attributes/testing.md:33-36

## rust-reference rr-18

**Question:** When should I choose a static over a const?

**Reference answer:** Prefer const unless large amounts of data are stored, the single address of a static is needed, or interior mutability is needed.

**Expected sources:** items/static-items.md

### B-4f57ac

> Answer: Constants should generally be preferred. Use a static when you store large amounts of data, when you need the single-address property of statics, or when you need interior mutability. Constants are inlined wherever they are used, and references to the same constant may not point to the same address.
> Sources: items/static-items.md:132-138; items/constant-items.md:13-14

### B-477f25

> Answer: Constants should generally be preferred. Use a static only if you store large amounts of data, need the single-address property of statics, or need interior mutability.
> Sources: items/static-items.md:132-138

### B-d1364c

> Answer: In general, prefer a constant. Use a static only when one of these is true:
> - Large amounts of data are being stored.
> - You need the single-address property of statics.
> - You need interior mutability.
> 
> Constants are inlined wherever they are used, and references to them are not guaranteed to point to the same address.
> Sources: items/static-items.md:131-138; items/constant-items.md:10-14

### B-93fe8e

> Answer: Constants should generally be preferred. Use a static only if:
> - you store large amounts of data,
> - you need the single-address property of statics, or
> - you need interior mutability.
> 
> The reason: constants are inlined wherever they are used and are not tied to a fixed memory location.
> Sources: items/static-items.md:132-138, items/constant-items.md:10-17

### B-c90962

> Answer: Constants should generally be preferred. Use a static only if you store large amounts of data, need the single-address property of statics, or need interior mutability.
> Sources: items/static-items.md:132-138

### B-93ad2b

> Answer: Constants should generally be preferred. Use a static when large amounts of data are stored, when you need the single-address property of statics, or when you need interior mutability. Constants are inlined wherever they are used and are not guaranteed to refer to the same address.
> Sources: items/static-items.md:134-138, items/constant-items.md:13-14

### B-ad7d37

> Answer: Constants should generally be preferred. Use a `static` only if you store large amounts of data, need the single-address property of statics, or need interior mutability.
> Sources: items/static-items.md:132-138

### B-754146

> Answer: In general, prefer constants. Use a static only when one of these is true:
> - large amounts of data are stored,
> - you need the single-address property of statics,
> - you need interior mutability.
> Sources: items/static-items.md:132-138

### B-0ff31d

> Answer: Constants should generally be preferred. Use a static only if you store large amounts of data, need the single-address property of statics, or need interior mutability.
> Sources: items/static-items.md:134-138

### B-b9a9e2

> Answer: Constants should generally be preferred. Choose a static only when you are storing large amounts of data, when you need the single-address property of statics (all references point to the same allocation), or when you need interior mutability.
> Sources: items/static-items.md:134-138, 12-13

## rust-reference rr-23

**Question:** I only need the macros of an external crate. How do I keep the crate itself from being linked, and does it work if I put that on something else than the extern crate line?

**Reference answer:** Put #[no_link] on the extern crate declaration. It may be applied only there; elsewhere rustc ignores it with a lint, which may become an error.

**Expected sources:** items/extern-crates.md

### B-2f3af1

> Answer: Put `#[no_link]` on the `extern crate` item. It prevents linking the crate, which is useful when only its macros are needed. The documents describe it only as applicable to an `extern crate` item and do not say what happens if it is placed elsewhere.
> Sources: items/extern-crates.md:66-82; attributes.md:243

### B-92398e

> Answer: Put `#[no_link]` on the `extern crate` item, for example `#[no_link] extern crate other_crate;`. The documents note this is useful when only a crate's macros are needed. It may only be applied to an `extern crate` declaration. In other positions, `rustc` ignores it and emits a lint, and this may become an error in the future.
> Sources: items/extern-crates.md:64-90

### B-0446d6

> Answer: Put `#[no_link]` on the `extern crate` item, for example `#[no_link] extern crate other_crate;`. It may only be applied to an `extern crate` declaration. In other positions, `rustc` ignores it but warns through a lint, and this may become an error in the future. Only the first use on an item has effect.
> Sources: items/extern-crates.md:64-93

### B-fabb9b

> Answer: Put `#[no_link]` on the `extern crate` item, for example `#[no_link] extern crate other_crate;`, which is useful when you only need its macros. The attribute may only be applied to an `extern crate` declaration. rustc ignores it in other positions but warns about it (lint), and this may become an error in the future. Only the first `no_link` on a declaration has effect.
> Sources: items/extern-crates.md:64-93

### B-d754d1

> Answer: Put `#[no_link]` on the `extern crate` declaration, for example `#[no_link] extern crate other_crate;`. It only works there: `no_link` may only be applied to an `extern crate` declaration. `rustc` ignores it elsewhere, warns about it (lint), and it may become an error in the future. Only the first `no_link` on a declaration has effect.
> Sources: items/extern-crates.md:64-95

### B-5f681f

> Answer: Put `#[no_link]` on the `extern crate` item, for example `#[no_link] extern crate other_crate;`. This keeps the crate from being linked, which helps when you only need its macros. The attribute may only be applied to an `extern crate` declaration. rustc ignores it in other positions and lints against that use, which may become an error in the future. Only the first `no_link` on a declaration has effect.
> Sources: items/extern-crates.md:64-95

### B-5d2f56

> Answer: Put `#[no_link]` on the `extern crate` declaration, for example `#[no_link] extern crate other_crate;`, and then use `other_crate::some_macro!()`. The attribute may only be applied to an `extern crate` declaration. In other positions, `rustc` ignores it but warns (a lint), and this may become an error in the future. Only the first use on a declaration has effect.
> Sources: items/extern-crates.md:66-96

### B-ae8889

> Answer: Put `#[no_link]` on the `extern crate` declaration, e.g. `#[no_link] extern crate other_crate;`. This keeps the crate from being linked, which helps when you only need its macros. It may only be applied to an `extern crate` declaration. `rustc` ignores it in other positions but warns about it, and that may become an error in the future. Only the first `no_link` on a declaration has effect.
> Sources: items/extern-crates.md:64-93

### B-0edfb9

> Answer: Put `#[no_link]` on the `extern crate` declaration, for example `#[no_link] extern crate other_crate;`. It may only be applied to an `extern crate` declaration. Elsewhere, rustc ignores it but warns (a lint), and this may become an error in the future. Only the first `no_link` on a declaration has effect.
> Sources: items/extern-crates.md:64-96

### B-19f646

> Answer: Put `#[no_link]` (no arguments) on the `extern crate` item to prevent linking the crate. The documents note this is useful when only the crate's macros are needed. They describe it only as applying to `extern crate` items and do not say what happens on other items.
> Sources: items/extern-crates.md:64-82; attributes.md:243

## rust-reference rr-24

**Question:** Does writing move on a closure mean that it can only be called once?

**Reference answer:** No. What counts is what the closure does with the captured values, not how it captures them: if it does not move out of them it is FnMut, and Fn if it does not mutate them either.

**Expected sources:** types/closure.md

### B-697839

> Answer: No. Every closure implements `FnOnce`, and which other call traits it implements depends on what it does with its captures, not how it captures them. A `move` closure that does not move out of its captures implements `FnMut`, and if it also does not mutate them it implements `Fn`.
> Sources: types/closure.md:634-645

### B-c8fdbf

> Answer: No. All closures implement `FnOnce`. A closure also implements `FnMut` if it does not move out of captured variables, and `Fn` if it also does not mutate them. A `move` closure can still implement `Fn` or `FnMut`, because the traits depend on what the closure does with the captured values, not on how it captures them.
> Sources: types/closure.md:634-645

### B-b8b6dd

> Answer: No. Every closure implements `FnOnce`. A closure that does not move out of its captures also implements `FnMut`, and one that neither mutates nor moves out of them also implements `Fn`. A `move` closure can still implement `Fn` or `FnMut`, because the traits depend on what the closure does with captured values, not how it captures them.
> Sources: types/closure.md:634-645

### B-fd6bc7

> Answer: No. Every closure implements `FnOnce`, but `move` closures may still implement `Fn` or `FnMut`. The traits depend on what the closure does with captured values, not on how it captures them. A closure that does not move out of its captures is `FnMut`, and one that also does not mutate them is `Fn`.
> Sources: types/closure.md:634-645

### B-157a82

> Answer: No. `move` closures may still implement `Fn` or `FnMut`. The traits a closure implements depend on what it does with its captured values, not how it captures them. Every closure implements `FnOnce`.
> Sources: types/closure.md:634-645

### B-99db51

> Answer: No. Every closure implements `FnOnce`. A closure that doesn't move out of its captured variables also implements `FnMut`, and one that neither mutates nor moves out of them also implements `Fn`. `move` closures may still implement `Fn` or `FnMut`, because the traits depend on what the closure does with the captured values, not how it captures them.
> Sources: types/closure.md:634-645

### B-7bc18b

> Answer: No. All closures implement `FnOnce`. A closure that does not move out of its captured variables also implements `FnMut`, and one that neither mutates nor moves out of them also implements `Fn`. `move` closures may still implement `Fn` or `FnMut`, because the traits depend on what the closure does with captured values, not on how it captures them.
> Sources: types/closure.md:634-645

### B-2ef11d

> Answer: No. Every closure implements `FnOnce`. A `move` closure can still implement `Fn` or `FnMut`, because the call traits depend on what the closure does with its captured values, not on how it captures them. A closure that does not move out of its captures is `FnMut`; one that also does not mutate them is `Fn`.
> Sources: types/closure.md:634-645

### B-e71e4d

> Answer: No. Every closure implements `FnOnce`. Which other traits it implements (`FnMut`, `Fn`) depends on what it does with the captured values, not how it captures them. A `move` closure that does not move out of its captures can still be `FnMut` or `Fn`.
> Sources: types/closure.md:634-645

### B-c4cc17

> Answer: No. `move` closures can still implement `Fn` or `FnMut`. The traits a closure implements depend on what it does with captured values, not on how it captures them. Every closure implements `FnOnce`. One that does not move out of captures is `FnMut`, and one that also does not mutate them is `Fn`.
> Sources: types/closure.md:634-645

## rust-reference rr-25

**Question:** An enum from another crate is marked non_exhaustive. Can I still turn its values into integers with `as`?

**Reference answer:** Yes, if only the enum itself is marked. If even one of its variants is marked non_exhaustive, the cast is an error outside the defining crate.

**Expected sources:** attributes/type_system.md

### B-722100

> Answer: Only if no variant is non-exhaustive. `#[non_exhaustive]` on the enum alone does not block `as` casts. If any single variant is marked `#[non_exhaustive]`, casting it with `as` from another crate is an error.
> Sources: attributes/type_system.md:172-201

### B-629944

> Answer: Yes, as long as no variant is itself marked `#[non_exhaustive]`. An enum marked `#[non_exhaustive]` with ordinary variants can still be cast. If any variant is non-exhaustive, an `as` cast from another crate is an error. Within the defining crate, `non_exhaustive` has no effect.
> Sources: attributes/type_system.md:170-200, attributes/type_system.md:21-22

## rust-reference rr-21

**Question:** If I put #![no_std] in my crate, can I be sure that the standard library is not in the finished program?

**Reference answer:** No. It only stops std from being linked automatically; an extern crate std in the crate or in one of its dependencies still links it.

**Expected sources:** names/preludes.md

### B-ebb5d6

> Answer: No. `no_std` does not prevent the standard library from being linked. An `extern crate std` in your crate or any of its dependencies still links `std`. `no_std` replaces the `std` prelude with the `core` prelude.
> Sources: names/preludes.md:92-108

### B-7498d3

> Answer: No. `no_std` does not prevent the standard library from being linked. Writing `extern crate std` in the crate or in any of its dependencies still links `std`. `no_std` switches the standard library prelude to the `core` prelude.
> Sources: names/preludes.md:92-96; names/preludes.md:107-108

### B-0cea01

> Answer: No. `no_std` does not prevent the standard library from being linked. Writing `extern crate std` is still valid in your crate or in any dependency, and that links `std` into the program. `no_std` swaps the `std` prelude for the `core` prelude. A `no_std` binary, dylib, cdylib or staticlib needs its own panic handler.
> Sources: names/preludes.md:92-108; panic.md:84-85

### B-97dc02

> Answer: No. `no_std` stops `std` from being linked automatically and switches the prelude to `core`. It does not prevent the standard library from being linked: `extern crate std` in your crate or in any dependency will still link `std` into the program.
> Sources: names/preludes.md:78-96

### B-3d76c4

> Answer: No. `no_std` only stops `std` from being linked automatically and switches the prelude to `core`. Writing `extern crate std` is still valid, in your crate or in any dependency, and it makes the compiler link `std` into the program.
> Sources: names/preludes.md:78-96

### B-e33027

> Answer: No. `no_std` does not stop the standard library from being linked. Writing `extern crate std` is still valid in the crate or in any of its dependencies, and doing so makes the compiler link `std`. `no_std` switches the prelude to `core` instead of `std`.
> Sources: names/preludes.md:92-96, 107-108

### B-ae73cb

> Answer: No. `no_std` stops `std` from being linked automatically and switches the prelude to `core`, but it does not prevent `std` from being linked. Writing `extern crate std` in the crate or in any dependency still links `std` into the program.
> Sources: names/preludes.md:78-96

## rust-reference rr-07

**Question:** My procedural macro outputs the literal -1. Does the code that receives it see a single token?

**Reference answer:** No, two: the minus sign and the literal, possibly wrapped in a group with implicit delimiters (Delimiter::None) when that is needed to keep parsing priorities.

**Expected sources:** procedural-macros.md

### B-cf111b

> Answer: It depends on the receiver. In procedural macro token trees, negation such as `-1` can be part of an integer or floating-point literal, so it can be one token. In `macro_rules` token trees, negation is never part of the literal. There `-1` is a separate `-` operator token followed by `1`.
> Sources: procedural-macros.md:336-355

