---
name: principle-type-system-discipline
description: "在设计类型、审查函数签名或在任何静态类型语言中编写代码时适用。让非法状态无法被表达、对具备特定语义的基础类型打标（branding）、在系统边界解析外部数据、穷尽分支变体，以及直接从权威 schema 中推导类型定义。"
license: MIT
---

# 类型系统规范（Type System Discipline）

让编译器挡下不可能的状态、混用的基础类型和没处理的分支变体。

- **给语义不同的基础类型打标（Brand semantic primitives）**。两个参数基础类型一样、意思不一样，就给各自单独的类型。创建时校验一次。
- **外部数据解析之前都是无类型的（Untyped）**。JSON、RPC 载荷、CLI 参数、配置、环境变量、数据库里的行，都在边界过一遍解析函数，产出带类型的模型。
- **类型从权威 schema 推出来**。某个 schema 文件掌握着形状，就从它推导，别手工再维护一份平行的。

TypeScript 的具体语法，见 **typescript-best-practices** skill。
