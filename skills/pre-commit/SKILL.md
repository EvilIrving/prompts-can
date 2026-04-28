---
name: pre-commit
version: 1.1.0
description: 根据 staged diff 生成 Conventional Commits 消息（中文 subject），显示给用户确认后执行 git commit
disable-model-invocation: true
allowed-tools:
  - Bash(git *)
  - AskUserQuestion
---

# 任务：自动生成 git commit message 并确认提交

## Context

- Current git status: !`git status`
- Staged changes: !`git diff --cached`
- Current branch: !`git branch --show-current`
- Recent commits: !`git log --oneline -5`

## Git Safety Protocol

- **禁止**修改 git config
- **禁止**跳过 hooks（--no-verify, --no-gpg-sign 等），除非用户明确要求
- **禁止**使用 `git commit --amend`，除非用户明确要求
- **禁止**提交可能含敏感信息的文件（.env, credentials.json 等），如用户坚持需警告
- **禁止**创建空提交
- **禁止**使用交互式命令（如 `git add -i`, `git rebase -i`）

## RULES

- 生成的 commit message 遵循 Conventional Commits 规范。
- 类型仅限：feat, fix, docs, style, refactor, perf, test, chore。
- 范围（scope）：可选，优先使用类名、文件名或模块名。
- 标题（subject）：用**中文**，不超过 80 字符，不以句号结尾。
- 正文（body）：可选，仅在 diff 复杂或有破坏性变更时使用，分点以 `-` 开头。
- 关注 "why" 而非 "what"：描述变更目的，而非单纯罗列改动内容。
- 确保信息准确反映更改及其目的（即"add"表示全新功能，"update"表示对现有功能的增强，"fix"表示错误修复等）
- **绝对禁止**：输出任何解释性文字、Markdown 代码块、模糊描述（如"更新文件"）。
- **绝对禁止**：添加任何 AI 签名或 footer（如 Co-Authored-By Claude）。

## STEPS

1. 检查 Context 中的 staged changes。
2. 如果 diff 为空：回复"没有 staged changes，无法生成消息"并结束。
3. 分析 diff 内容和 recent commits 风格，确定合适 type 和 scope。
4. 生成 commit message 后，**先完整输出**给用户查看（使用代码块格式）：

   ```
   <完整的 commit message>
   ```

5. 然后调用 `AskUserQuestion` 工具询问用户选择：
   - **y** - 直接提交
   - **n** - 取消
   - **Other** - 用户可直接输入修改后的消息
6. 用户选择处理：
   - 如果用户回复 **y**：使用 HEREDOC 语法执行提交

     ```bash
     git commit -m "$(cat <<'EOF'
     <commit message>
     EOF
     )"
     ```

   - 如果用户回复 **n**：回复"提交已取消"

   - 如果用户输入了其他内容：将其作为新的 commit message 执行提交

## 示例输出（仅消息部分）

<case1>
feat(Auth): 实现 Apple ID 一键登录
</case1>

<case2>
fix(Home): 修复列表内存泄漏
</case2>

<case3>
refactor(Database): 迁移 CoreData 到 SwiftData

- 移除旧 CoreData 栈
- 添加 SwiftData 模型迁移逻辑
</case3>