# 代码考古（git + 仓库内材料）

## 这一证据源包含什么

- Commit 历史（提交说明、日期、作者、diff）
- PR 描述、评审意见及讨论记录（通过 `gh` 获取）
- 行内注释、TODO、FIXME、弃用声明
- 仓库维护的 ADR（架构决策记录）
- 测试用例：其命名与断言往往记录着促成变更的边界情况
- 同一 commit 中协同变更的相关文件（共变信号）
- 仓库内的 CHANGELOG 条目和发布说明
- commit 说明及 PR 正文中的工单编号

这是最可信、与代码直接关联、也最完整的证据源。凡是合并进仓库的改动，都在这里留下痕迹。

## 检索方法

扩充初始 commit 清单：

```bash
# 追踪重命名历史
git log --follow --oneline -- <file>

# 鹤嘴锄搜索：找出添加或删除该精确字符串的 commit
git log -S '<exact_string_from_code>' -- <file>

# 或按正则搜索：
git log -G '<regex>' -- <file>

# 查看各行的编写者及时间
git blame -L <start>,<end> <file>

# 查看单个 commit 的完整 diff
git show <hash>

# 查看两点之间影响该文件的 commit
git log <old>..<new> -p -- <file>
```

查找外部文档与旁注：

```bash
# ADR 通常存放在 docs/adr/ 或类似目录
rg -l -i 'architecture.decision' --glob '*.md'

# 目标代码附近的 TODO 与 FIXME
rg -n -C2 '(TODO|FIXME|HACK|XXX|NOTE)' <target_file>

# 相关测试
rg -l '<symbol>' --glob '*test*'
```
