---
name: principle-migrate-callers-then-delete-legacy-apis
description: "在仍有旧调用方存活的情况下引入全新内部 API 时适用。集中在同一个波次中完成全部迁移并彻底删除旧 API，绝不为过渡保留无意义的兼容层。"
license: MIT
---

# 全量迁移后废弃旧接口（Migrate Callers Then Delete Legacy APIs）

- 更新测试用例以对全新契约进行断言，彻底删除仅用于保护重构前内部实现细节的陈旧测试。

**适用场景**：
- 没有外部第三方用户依赖向后兼容性。
- 项目完全能够容纳统一协调的破坏性变更。
- 全新 API 属于系统架构简化或重构专项的一部分。