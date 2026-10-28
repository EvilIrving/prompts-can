# 搜索笔记（Search notes）

搜索功能支持用户按标题或正文内容查找笔记、查阅匹配到的笔记，并能明确区分“未匹配到结果”与“搜索服务不可用”。

## Sub-features

- `search-open`：从各受支持的浏览器入口打开搜索。
- `search-match`：返回标题与正文匹配项，不改动任何笔记数据。
- `search-open-result`：在笔记编辑器中打开搜索结果。
- `search-empty`：对无匹配项的查询展示完整的空状态。
- `search-clear`：清空查询词并恢复近期笔记视图。
- `search-cli`：在终端中返回相同的匹配笔记。

## How to get to it (user POV)

- 点击浏览器工具栏中的 `Search` 按钮。
- 当焦点处于非可编辑区域时，在浏览器中按下 `/` 键。
- 在终端中执行 `notes search <query>`。

## Driving it with control-notes

Preconditions:

- Notes 在 `http://127.0.0.1:4173` 处于健康状态。
- 一次性临时数据目录中包含标题为 `Quarterly plan`、正文为 `Draft budget` 的笔记。
- `control-notes doctor` 报告预期的 URL 与数据目录。

- **工具栏入口**。点击 `Search` 按钮。执行 `control-notes browser click --role button --name "Search"`。弹出名为 `Search notes` 的对话框，焦点落在搜索框中。
- **键盘入口**。关闭对话框，聚焦页面空白处，按下 `/` 键。执行 `control-notes browser press --key "/"`。弹出相同的对话框，且页面不会意外输入斜杠字符。
- **标题匹配**。键入 `quarterly`。执行 `control-notes browser fill --role searchbox --name "Search notes" --value "quarterly"`。`Search results` 列表中出现 `Quarterly plan`，且不包含 `Grocery list`。
- **正文匹配**。将查询词替换为 `budget`。执行 `control-notes browser fill --role searchbox --name "Search notes" --value "budget"`。搜索结果 `Quarterly plan` 保持可见，并附带正文匹配摘要。
- **打开结果**。点击 `Quarterly plan`。执行 `control-notes browser click --role link --name "Quarterly plan"`。对话框关闭，编辑器标题显示为 `Quarterly plan`。
- **空状态**。重新打开搜索并输入 `volcano`。执行 `control-notes browser fill --role searchbox --name "Search notes" --value "volcano"`。搜索完成后出现名为 `No matching notes` 的状态提示。
- **清空查询词**。点击 `Clear search`。执行 `control-notes browser click --role button --name "Clear search"`。搜索框变为空，`Recent notes` 区域取代搜索结果列表。
- **CLI 匹配**。在终端中搜索。执行 `control-notes cli -- notes search "quarterly" --format json`。退出码为 `0`，stdout 包含一个标题为 `Quarterly plan` 的对象。
- **CLI 未命中**。搜索不存在的值。执行 `control-notes cli -- notes search "volcano" --format json`。退出码为 `0`，stdout 为 `[]`。
- **取证证明**。捕获包含匹配结果的状态。执行 `control-notes browser snapshot --aria --path artifacts/search/results.aria.txt` 与 `control-notes browser screenshot --path artifacts/search/results.png`。两份产物均清晰体现 Notes 应用标识、查询词以及 `Quarterly plan`。

## Gotchas

- 当编辑器或搜索框处于聚焦状态时按下 `/` 键会输入字符，而不会唤起搜索。
- 搜索结果更新经过轻微防抖。等待结果列表或空状态出现，不要使用固定时长的 sleep。
- 除非用户启用 `Include archived`，否则已归档笔记不会进入搜索结果。
- CLI 默认输出人类可读格式。使用 `--format json` 进行稳定断言。
- 打开搜索结果会改变浏览器状态。在验证其他查询词前，需重新打开搜索对话框。