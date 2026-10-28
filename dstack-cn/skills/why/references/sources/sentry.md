# Sentry 错误历史

## 检索方法

使用 Sentry MCP。

1. **摸底**：若不知道项目标识（slug）和组织名：

   ```
   find_organizations
   find_projects
   ```

2. **检索与目标代码相关的 Issue**：

   ```
   search_issues (自然语言检索，如 "errors in PaymentService timeout"、"unhandled exceptions in uploadFile")
   ```

   根据目标代码所处理的异常类名、函数名或类名、所检查的报错文本以及文件路径来构造查询。

3. **按发布版本与时间窗口缩小范围**：

   ```
   search_issue_events (按 release、时间、环境、trace ID、tags 过滤)
   get_issue_tag_values (针对某个 Issue，查看其在各版本、用户、环境中的分布)
   ```

   针对疑似相关的 Issue，核对**首次出现**与**末次出现**时间（停止报错的时间是否与目标代码发布日期吻合？）、**受影响版本**（哪些版本发生过，哪个版本是修复版？）以及**发生频率走势**（是否突增后被解决？）。

4. **拉取完整事件以获取上下文**：

   ```
   get_sentry_resource (传入 Sentry URL 或 类型+ID)
   ```

   调用栈是否穿过了目标代码？标签（tags）和面包屑（breadcrumbs）记录的上下文是否吻合目标代码所防御的异常场景？

5. **检查目标代码附近的发布版本**：

   ```
   find_releases (在目标代码的 commit 日期前后)
   ```

   将发布版本号与 PR 合并日期进行交叉核对。

6. **谨慎使用 Seer**：

   ```
   analyze_issue_with_seer
   ```

   Seer 的 AI 根因分析只作为假设线索的生成器，必须当作推论而非权威结论。实际发生的事件与调用栈才是第一手证据。

## 返回格式

针对每个相关的 Issue，整理并输出：
- Issue ID 及标题
- 项目与组织名
- 首次出现 / 末次出现时间戳
- 事件总数（以及采样率，若已知）
- 受影响的版本列表
- 具有代表性的调用栈片段，展示其与目标代码的关联（逐字摘录，不要总结）
- 首次/末次出现时间与目标代码发布日期的相关性
- Issue 链接
- 相关的作者评论或解决说明
