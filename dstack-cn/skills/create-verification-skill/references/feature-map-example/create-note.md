# 创建笔记（Create a note）

创建笔记功能支持用户在浏览器或 CLI 中保存带标题的笔记、取消未完成的草稿，并通过第二个面向用户的视图核实已保存的内容。

## Sub-features

- `create-open`：从各浏览器入口打开空白编辑器。
- `create-save`：持久化保存标题和正文。
- `create-cancel`：放弃未完成的浏览器草稿。
- `create-cli`：在终端中创建相同形态的笔记。

## How to get to it (user POV)

- 点击浏览器工具栏中的 `New note` 按钮。
- 当焦点处于非可编辑区域时，在浏览器中按下 `n` 键。
- 在终端中执行 `notes create --title <title> --body <body>`。

## Driving it with control-notes

Preconditions:

- Notes 在 `http://127.0.0.1:4173` 处于健康状态。
- 当前不存在标题为 `Release checklist` 的笔记。
- `control-notes doctor` 报告预期的 URL 以及一次性临时数据目录。

- **打开编辑器**。点击 `New note`。执行 `control-notes browser click --role button --name "New note"`。名为 `Note editor` 的表单出现，焦点落在 `Title` 输入框。
- **输入内容**。键入标题与正文。执行 `control-notes browser fill --role textbox --name "Title" --value "Release checklist"` 与 `control-notes browser fill --role textbox --name "Body" --value "Tag and publish"`。`Save note` 按钮变为可用状态。
- **保存笔记**。点击 `Save note`。执行 `control-notes browser click --role button --name "Save note"`。出现名为 `Note saved` 的状态提示，标题显示为 `Release checklist`。
- **确认持久化**。返回笔记列表并重新打开该笔记。执行 `control-notes browser click --role link --name "All notes"` 与 `control-notes browser click --role link --name "Release checklist"`。编辑器正确展示两项已保存的值。
- **取消草稿**。新建笔记，输入 `Discard me`，然后点击 `Cancel`。执行 `control-notes browser click --role button --name "New note"`、`control-notes browser fill --role textbox --name "Title" --value "Discard me"` 与 `control-notes browser click --role button --name "Cancel"`。页面返回笔记列表，且列表中没有 `Discard me` 链接。
- **CLI 入口**。创建第二篇笔记。执行 `control-notes cli -- notes create --title "CLI note" --body "Created from terminal" --format json`。退出码为 `0`，stdout 包含新笔记的 ID 与标题。
- **取证证明**。从 `All notes` 重新打开两篇已保存的笔记。执行 `control-notes browser snapshot --aria --path artifacts/create-note/list.aria.txt` 与 `control-notes browser screenshot --path artifacts/create-note/list.png`。产物中清晰显示 `Release checklist` 与 `CLI note`。

## Gotchas

- 当文本框处于聚焦状态时按下 `n` 键会输入字符，而不会打开新编辑器。
- 保存时标题两端空格会被自动修剪。断言渲染后的标题，不要断言草稿输入值。
- 仅凭保存成功的状态提示不足以作为证明。必须从列表中重新打开该笔记核验。
- 测试夹具清理时删除 `Release checklist` 与 `CLI note`，但完好保留对应的取证产物。