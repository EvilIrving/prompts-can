# TypeScript 模式

本参考文档包含 `SKILL.md` 中各项规则的代码示例。其底层原理跨语言通用，详见 **type-system-discipline** 和 **boundary-discipline** principle skill。

## Branded types（品牌类型）

为基础类型打上品牌标记，防止混淆。在系统边界处校验一次，下游代码直接信任该类型。

```ts
type AgentId = string & { readonly __brand: "AgentId" };

function isAgentId(input: string): input is AgentId {
  return isUUID(input);
}

function parseAgentId(input: string): AgentId {
  if (!isAgentId(input)) throw new Error(`Invalid agent id: ${input}`);
  return input;
}

function focusAgent(id: AgentId): void {
  /* input is trusted */
}
```

遵循 `readonly __brand: 'X'` 的形式，不要自造新的命名规范。

## Discriminated unions（可辨识联合）

使用字面量判别属性建模变体。每个变体共享相同的字段名，且每个变体的值唯一，从根本上防止不可能的状态组合。

```ts
// Don't. Boolean + optionals lets contradictory states exist.
type DiffState = { loading: boolean; diff?: GitDiff; error?: string };

// Do. Only valid states exist.
type DiffState =
  | { kind: "loading" }
  | { kind: "ready"; diff: GitDiff }
  | { kind: "error"; error: string };
```

统一选定一个判别属性名（`kind`、`type` 或 `tag`）并在项目中保持一致。

## Constructive modeling（构造式建模）

由全部合法的构件组成类型，而不是用运行时检查去约束一个松散类型。

非空数组，借助变长元组表达：

```ts
type NonEmpty<T> = [T, ...T[]];

// Don't: T[] plus a length check every caller must repeat
function pickWinner(entries: string[]): string {
  if (entries.length === 0) throw new Error("no entries");
  return entries[Math.floor(Math.random() * entries.length)];
}

// Do: an empty value of the type can't exist
function pickWinner(entries: NonEmpty<string>): string {
  return entries[Math.floor(Math.random() * entries.length)];
}
```

当接收到普通 `T[]` 时，用守卫收窄一次，之后该约束便通过类型传递：

```ts
const isNonEmpty = <T>(arr: T[]): arr is NonEmpty<T> => arr.length > 0;
```

偶数长度，建模为成对数组：

```ts
type Pairs<T> = [T, T][];
```

时间范围，建模为起始时间加持续时长：

```ts
// Don't: a comment holds the invariant
type TimeRange = { start: Date; end: Date }; // start <= end

// Do: a negative range can't be written; derive end when needed
type TimeRange = { start: Date; durationMs: number };
```

`durationMs` 保持普通数字类型即可。仅在容易把未校验的原始数字误传给时长参数时，才按品牌类型进行标记，不必条件反射式地处处打标。先选择让非法状态无法构造的表示方式，再在其上暴露所需的读取接口（如 `pairs.flat()` 或 `rangeEnd()` 辅助函数）。

## Simplest total type（最简全函数类型）

不要无差别地收紧所有类型。当所有操作都能覆盖全集时，保留 `T[]`：

```ts
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0); // [] is 0, fine
```

仅在松散类型迫使调用点出现自欺欺人的断言时，才收紧类型。典型的警示信号包括 `!`、`arr[0] as T` 以及抛出“本不该发生”的异常：

```ts
// Don't: partiality smuggled past the compiler
function newestSession(sessions: Session[]): Session {
  return sessions.at(0)!;
}

// Do: strengthen the input; the assertion disappears
function newestSession(sessions: NonEmpty<Session>): Session {
  return sessions[0];
}
```

将返回值放宽为 `Session | undefined` 是另一种保持全函数特性的签名形式。

## `unknown` over `any`（优先使用 `unknown`）

外部传入的数据始终标注为 `unknown`，使用前必须收窄。

```ts
// Don't
function handle(input: any) {
  return input.foo.bar;
}

// Do
function handle(input: unknown) {
  if (typeof input === "object" && input !== null && "foo" in input) {
    // narrowed; compiler verifies access
  }
}
```

外部来源包括 RPC 载荷、`JSON.parse`、`postMessage`、IPC、文件内容、环境变量、数据库查询结果等。

## Schemas before hand-rolled guards（优先使用 Schema 代替手动守卫）

在为外部数据手写逐属性的类型守卫前，先查看代码库已有的运行时 schema 库和既有 schema。让单一 schema 掌控校验，并由此派生 TypeScript 类型。不要同时维护 schema、重复的 interface 以及容易脱节的手写守卫。

```ts
import { z } from "zod";

const UserSchema = z.object({
  id: z.string().uuid(),
  role: z.enum(["admin", "member"]),
});

type User = z.infer<typeof UserSchema>;

function parseUser(input: unknown): User {
  return UserSchema.parse(input);
}
```

当失败属于正常分支时使用 `safeParse`。代码库使用其他 schema 库时，调用对应的类型推导工具。不要为了单个守卫引入新的 schema 依赖，统一沿用项目已信赖的 schema 体系。

## No `as` casts（禁止直接使用 `as` 断言）

每一个未经校验的 `as` 都是潜伏的运行时崩溃点。只有在类型系统验证了属性断言后才能转换。

```ts
import { z } from "zod";

// Don't
const user = data as User;

// Don't
function isUser(data: unknown): data is User {
  return typeof data === "object" && data !== null && "id" in data;
}

// Do
const userSchema = z.object({ id: z.string(), name: z.string() });
type User = z.infer<typeof userSchema>;

function parseUser(data: unknown): User {
  return userSchema.parse(data);
}
```

如果先定义了类型，在校验器上明确标注它所证明的目标类型。这样编译器会拒绝无法完全覆盖该类型的校验器。例如删除下面对象里的 `name`，赋值就会报错：

```ts
type User = { id: string; name: string };

const userSchema: z.ZodType<User> = z.object({ id: z.string(), name: z.string() });
```

从现有代码中重构移除 `as` 时，定位 TypeScript 无法推导的根本原因：

- 缺少判别属性：增加判别属性，改用可辨识联合。
- 源类型过宽（如 `Record<string, unknown>`）：收窄类型。
- 未类型化的边界：使用掌控该结构的 schema 进行解析。只有在不存在 schema 时才新建。
- 语言确实无法表达的约束：使用品牌类型或 `satisfies`。

## Narrowing hierarchy（类型收窄层级）

从最优到万不得已的收窄手段排序：

1. **可辨识联合 switch / if：** 编译器自动完成收窄。
2. **`in` 操作符：** `"key" in obj` 收窄至包含该键的变体。
3. **`typeof` / `instanceof`：** 用于基础类型和类实例。
4. **自定义类型守卫：** 在上述手段不足时使用。
5. **`as` 断言：** 仅在完成校验后作为最后手段。

```ts
function area(s: Shape): number {
  if ("radius" in s) return Math.PI * s.radius ** 2; // narrowed to circle
  return s.width * s.height; // narrowed to rect
}
```

## Type guards（类型守卫）

类型守卫必须真正核实断言条件。给出虚假保证的类型守卫比直接写 `as` 更坏。

```ts
function isCircle(s: Shape): s is Shape & { kind: "circle" } {
  return s.kind === "circle";
}
```

条件允许时优先使用判别属性收窄。

## Exhaustiveness（穷举检查）

在 default 分支中，将判别值赋给一个 `never` 类型的局部变量。

```ts
// Value-returning switch
function area(s: Shape): number {
  switch (s.kind) {
    case "circle":
      return Math.PI * s.radius ** 2;
    case "rect":
      return s.width * s.height;
    default: {
      const _exhaustive: never = s;
      return _exhaustive;
    }
  }
}

// Void switch
function handle(s: Shape): void {
  switch (s.kind) {
    case "circle":
      drawCircle(s);
      break;
    case "rect":
      drawRect(s);
      break;
    default: {
      const _exhaustive: never = s;
      void _exhaustive;
    }
  }
}
```

有返回值的 switch 中使用 return 形式，语句 switch 中使用 void 形式。

## `satisfies` over `as`（优先使用 `satisfies`）

`satisfies` 在校验结构的同时不会宽化字面量类型。

```ts
// Don't. Widens, loses literal types.
const config = { theme: "dark", cols: 3 } as Config;

// Do. Validates AND preserves literal types.
const config = { theme: "dark", cols: 3 } satisfies Config;
// config.theme is "dark" (literal), not string
```

## Boundary validation（边界校验）

在外部数据传入的边界处校验一次，系统内部充分信任类型。详见 **boundary-discipline** principle skill。

- **网络传输格式**（proto、JSON-RPC）：解析时使用 `ignoreUnknownFields`，防止向后兼容的协议变更破坏旧客户端。
- **持久化 JSON：** 带版本号的数据块，并在解析外层包裹 try/catch。
- **避免在调用链深处重复校验**。

## Schema-derived types（派生类型优先）

当 `.proto`、OpenAPI 规范、GraphQL schema 或数据库迁移已经定义了数据结构时，直接基于生成的类型进行派生，不要重复手写。

```ts
// Don't. Duplicate shape, drifts when the schema changes.
type CheckSummary = {
  totalCount: number;
  checks: { name: string; status: string }[];
};
function renderChecks(s: CheckSummary) {
  /* ... */
}

// Do. Derive from the generated schema type.
import type { ChecksMessage } from "<generated module>";
function renderChecks(s: Pick<ChecksMessage, "totalCount" | "checks">) {
  /* ... */
}
```

在编写新接口前，优先考虑使用 `Pick`、`Omit`、`Parameters`、`ReturnType`、`Awaited`、`typeof` 等工具类型。

## Object args（对象传参）

```ts
// Don't. Swap two args, still compiles.
openFile(uri, {
  startLineNumber: 10,
  startColumn: 1,
  endLineNumber: 10,
  endColumn: 1,
});

// Do. Order-independent, self-documenting.
openFile({
  uri,
  selection: {
    startLineNumber: 10,
    startColumn: 1,
    endLineNumber: 10,
    endColumn: 1,
  },
});
```

热路径上可以跳过：逐帧渲染、分词器、解析器，以及任何关注对象分配开销的紧密循环中。
