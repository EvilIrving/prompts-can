---
name: typescript-best-practices
description: "TypeScript 最佳实践。阅读或编辑任何 .ts 或 .tsx 文件时使用。"
license: MIT
---

# TypeScript 最佳实践

优先应用 **type-system-discipline** principle skill。

| 规则 | 摘要 |
|------|---------|
| Discriminated unions（可辨识联合） | 用 `kind` 字面量区分变体，使非法状态无法在类型系统中表达。禁止使用全选填字段的配置包对象。 |
| Branded types（品牌类型） | 用 `& { readonly __brand: "X" }` 标记基础类型，防止混用。在边界处校验一次。品牌标记必须来自校验型类型守卫（`input is AgentId`），决不能直接用 `as`。 |
| Constructive modeling（构造式建模） | 构建合法的类型结构，让非法值无法构造。非空数组用 `[T, ...T[]]`，偶数长度用 `[T, T][]`，时间范围用 `start` 加 `duration`。依靠类型结构约束，而非运行时断言或期待细化类型。 |
| Simplest total type（最简全函数类型） | 只要所有操作都能覆盖全集，就保持使用 `T[]`。仅在松散类型迫使你使用 `!`、强制转换或抛出“本不该发生”的异常时，才收紧为 `NonEmpty<T>`。 |
| `unknown` over `any`（优先使用 `unknown`） | 外部传入的数据一律标注为 `unknown`。 |
| Schemas before guards（优先使用 Schema 代替手动守卫） | 在手写逐属性的类型守卫前，优先使用代码库已有的运行时 schema 库，并通过 schema 推导类型（如 `z.infer`）。 |
| No `as` casts（禁止直接使用 `as` 断言） | 每一个未经校验的 `as` 都是潜伏的运行时崩溃风险。仅在完成校验后才能转换。 |
| Narrowing hierarchy（类型收窄层级） | 判别属性 switch > `in` 操作符 > `typeof`/`instanceof` > 自定义类型守卫 > `as`。 |
| Type guards（类型守卫） | 守卫必须真实检验判定条件。虚假的类型守卫比 `as` 更危险，它会把缺陷掩盖在看似安全的函数名背后。统一命名为 `isX` 或 `hasX`。 |
| Exhaustiveness（穷举检查） | 在 default 分支中内联 `const _exhaustive: never = x;`，这样新增变体时编译器会自动报错。 |
| `satisfies` over `as`（优先使用 `satisfies`） | 在保留字面量类型推导的同时校验值的结构，避免类型泛化。 |
| Boundary validation（边界校验） | 在数据进入系统的边界处进行解析，转化为具名的领域类型。无论形式如何，外部的 `Record<string, unknown>` 在该解析点截止。系统内部充分信任类型。参考 **boundary-discipline** principle skill。 |
| Schema-derived types（派生类型优先） | 声明新接口前，优先考虑使用 `Pick`/`Omit`/`Parameters`/`ReturnType`/`Awaited`/`typeof` 等工具类型。 |
| Object args（对象传参） | 传递对象参数而非位置参数，使调用端参数意图自解释。热路径（如逐帧渲染、分词器、解析器）可例外。 |
| Real tests（真实验证） | 凡是能真实运行的代码，决不轻易 mock。优先使用测试框架原生提供的真实测试原语及资源释放/泄漏检查机制，并在运行的构建产物中验证 UI。仅对无法在本地运行的环境使用 mock。 |
| Structured telemetry（结构化遥测） | 优先输出带有充足上下文（如追踪 ID）的结构化日志以供调试定位。发布的代码中禁止残留 `console.log`。 |

代码示例见 `references/patterns.md`。
