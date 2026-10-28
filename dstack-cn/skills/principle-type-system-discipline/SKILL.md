---
name: principle-type-system-discipline
description: "在设计类型、审查函数签名或在任何静态类型语言中编写代码时适用。让非法状态无法被表达、对具备特定语义的基础类型打标（branding）、在系统边界解析外部数据、穷尽分支变体，以及直接从权威 schema 中推导类型定义。"
license: MIT
---

# 类型系统规范（Type System Discipline）

让编译器直接拦截所有非法状态、混淆的基础类型以及未处理的分支变体。优先通过精确设计类型让错误与特殊边界在物理上无法产生，而不是在下游堆砌大量冗余的异常处理器。关于 TypeScript 的具体语法规范，参见 `typescript-best-practices` skill。

- **对语义不同的基础类型打标（Brand semantic primitives）**。`UserId` 与 `OrderId` 底层尽管都是字符串，但绝不能互相混用。为每个类型分配专属定义（如 TypeScript 中的 branded intersection 交叉类型，或其他语言中的 newtype）。在创建时校验一次，下游逻辑绝对信任该类型。若两个参数共享同一基础类型但表达不同业务语义，对其打标隔离。
- **外部数据在解析前一律视为无类型（Untyped）**。RPC 载荷、JSON、IPC 消息、CLI 参数、配置文件、环境变量、数据库数据行。在每个系统边界处配备专门的解析函数，将非结构化输入转换为强类型领域模型。关于校验逻辑的落脚点，遵循 **boundary-discipline** principle skill。
- **直接从权威真实源 Schema 推导类型**。当 Protocol Buffers、OpenAPI 规范、GraphQL schema、数据库迁移文件、设计令牌（design tokens）或其他实体文件掌握数据结构所有权时，直接由其自动推导类型，严禁纯手工维护平行的重复定义。参见 **encode-lessons-in-structure** principle skill。