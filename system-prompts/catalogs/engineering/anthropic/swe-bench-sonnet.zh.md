# Claude 在 SWE-Bench 上的表现

**原文：** https://www.anthropic.com/engineering/swe-bench-sonnet  
**公司：** Anthropic  
**类型：** Engineering  
---

## 用 Claude 3.5 Sonnet 刷新 SWE-bench Verified 标杆

**发布于 2025 年 1 月 6 日**

SWE-bench 是一项 AI 评测基准，评估模型完成真实软件工程任务的能力。

我们的最新模型——升级版 Claude 3.5 Sonnet——在软件工程评测 SWE-bench Verified 上达到 **49%**，超过此前 SOTA 模型的 45%。本文解释我们围绕模型构建的「agent」，旨在帮助开发者从 Claude 3.5 Sonnet 中获得尽可能好的表现。

SWE-bench 评估模型完成真实软件工程任务的能力。具体而言，它测试模型能否解决来自热门开源 Python 仓库的 GitHub issue。基准中每个任务都会给 AI 模型一个已搭建好的 Python 环境，以及该 issue 被解决前一刻的仓库 checkout（本地工作副本）。模型需要理解、修改并测试代码，再提交提议的解决方案。

每个解决方案对照关闭原 GitHub issue 的真实 PR 中的单元测试打分。这检验 AI 是否达到原人类 PR 作者同等功能。

SWE-bench 评估的不只是孤立的 AI 模型，而是整个「agent」系统。此处的 agent 指 AI 模型与其外围软件脚手架（scaffolding）的组合。脚手架负责生成送入模型的 prompt、解析模型输出以采取行动，并管理交互循环——把上一次行动的结果并入下一次 prompt。即便底层模型相同，不同脚手架下 agent 在 SWE-bench 上的表现也可相差很大。

还有许多其它衡量大语言模型编码能力的基准，但 SWE-bench 因几方面原因更受欢迎：

- 它使用真实项目中的真实工程任务，而非竞赛或面试式题目；
- 尚未饱和——仍有很大提升空间。尚无模型在 SWE-bench Verified 上突破 50%（写作时升级版 Claude 3.5 Sonnet 为 49%）；
- 它衡量整个 agent，而非孤立模型。开源开发者与初创公司通过优化脚手架，在同一模型上大幅提升表现，已有很多成功案例。

注意：原始 SWE-bench 数据集包含一些在没有 GitHub issue 之外额外上下文时无法解决的任务（例如关于应返回的具体错误信息）。SWE-bench-Verified 是经人工审阅、确认可解的 500 题子集，因此最清晰地衡量编码 agent 的表现。本文所指即该基准。

## 达到 SOTA

### Tool Using Agent（使用工具的 Agent）

为升级版 Claude 3.5 Sonnet 优化 agent 脚手架时，我们的设计哲学是：尽量把控制权交给语言模型本身，脚手架保持最小。agent 拥有一份 prompt、一个用于执行 bash 命令的 Bash Tool，以及一个用于查看与编辑文件/目录的 Edit Tool。我们持续采样，直到模型判定已完成，或超出 200k 上下文长度。该脚手架让模型用自己的判断推进问题，而不是被硬编码进固定模式或工作流。

prompt 概述了建议步骤，但对此任务并不过长或过细。模型可自由决定如何在步骤间移动，而不是严格、离散的状态转移。若你对 token 不敏感，明确鼓励模型产出长回复会有帮助。

以下是我们 agent 脚手架中的 prompt：

```text
<uploaded_files>
{location}
</uploaded_files>
I've uploaded a python code repository in the directory {location} (not in /tmp/inputs). Consider the following PR description:

<pr_description>
{pr_description}
</pr_description>

Can you help me implement the necessary changes to the repository so that the requirements specified in the <pr_description> are met?
I've already taken care of all changes to any of the test files described in the <pr_description>. This means you DON'T have to modify the testing logic or any of the tests in any way!

Your task is to make the minimal changes to non-tests files in the {location} directory to ensure the <pr_description> is satisfied.

Follow these steps to resolve the issue:
1. As a first step, it might be a good idea to explore the repo to familiarize yourself with its structure.
2. Create a script to reproduce the error and execute it with `python <filename.py>` using the BashTool, to confirm the error
3. Edit the sourcecode of the repo to resolve the issue
4. Rerun your reproduce script and confirm that the error is fixed!
5. Think about edgecases and make sure your fix handles them as well

Your thinking should be thorough and so it's fine if it's very long.
```

模型的第一个工具执行 Bash 命令。schema 很简单，只接收要在环境中运行的命令。但工具描述承载更多信息：包括转义输入、无互联网访问、以及如何在后台运行命令等更详细说明。

Bash Tool 规格如下：

```json
{
  "name": "bash",
  "description": "Run commands in a bash shell\n
* When invoking this tool, the contents of the \"command\" parameter does NOT need to be XML-escaped.\n
* You don't have access to the internet via this tool.\n
* You do have access to a mirror of common linux and python packages via apt and pip.\n
* State is persistent across command calls and discussions with the user.\n
* To inspect a particular line range of a file, e.g. lines 10-25, try 'sed -n 10,25p /path/to/the/file'.\n
* Please avoid commands that may produce a very large amount of output.\n
* Please run long lived commands in the background, e.g. 'sleep 10 &' or start a server in the background.",
  "input_schema": {
    "type": "object",
    "properties": {
      "command": {
        "type": "string",
        "description": "The bash command to run."
      }
    },
    "required": ["command"]
  }
}
```

模型的第二个工具（Edit Tool）复杂得多，包含查看、创建与编辑文件所需的一切。同样，工具描述为模型提供了如何使用的详细信息。

我们在大量 agent 任务上为这些工具的描述与规格投入了大量精力。我们测试模型可能误解规格或误用工具的各种方式，再编辑描述以预先化解这些问题。我们认为：设计给模型用的工具接口，应像设计给人类用的工具接口一样受到重视。

Edit Tool 描述如下：

```json
{
  "name": "str_replace_editor",
  "description": "Custom editing tool for viewing, creating and editing files\n
* State is persistent across command calls and discussions with the user\n
* If `path` is a file, `view` displays the result of applying `cat -n`. If `path` is a directory, `view` lists non-hidden files and directories up to 2 levels deep\n
* The `create` command cannot be used if the specified `path` already exists as a file\n
* If a `command` generates a long output, it will be truncated and marked with `<response clipped>` \n
* The `undo_edit` command will revert the last edit made to the file at `path`\n
\n
Notes for using the `str_replace` command:\n
* The `old_str` parameter should match EXACTLY one or more consecutive lines from the original file. Be mindful of whitespaces!\n
* If the `old_str` parameter is not unique in the file, the replacement will not be performed. Make sure to include enough context in `old_str` to make it unique\n
* The `new_str` parameter should contain the edited lines that should replace the `old_str`",
  ...
}
```

我们提升表现的一种方式是让工具更「防错」。例如：agent 离开根目录后，模型有时会弄错相对路径。为防止这一点，我们简单要求工具始终使用绝对路径。

我们尝试了多种指定对已有文件编辑的策略，可靠性最高的是字符串替换：模型指定用 `new_str` 替换给定文件中的 `old_str`。仅当 `old_str` 恰好有一处匹配时才会替换；若匹配更多或更少，模型会看到相应错误信息以便重试。

Edit Tool 的 input schema 如下：

```json
"input_schema": {
  "type": "object",
  "properties": {
    "command": {
      "type": "string",
      "enum": ["view", "create", "str_replace", "insert", "undo_edit"],
      "description": "The commands to run. Allowed options are: `view`, `create`, `str_replace`, `insert`, `undo_edit`."
    },
    "file_text": {
      "description": "Required parameter of `create` command, with the content of the file to be created.",
      "type": "string"
    },
    "insert_line": {
      "description": "Required parameter of `insert` command. The `new_str` will be inserted AFTER the line `insert_line` of `path`.",
      "type": "integer"
    },
    "new_str": {
      "description": "Required parameter of `str_replace` command containing the new string. Required parameter of `insert` command containing the string to insert.",
      "type": "string"
    },
    "old_str": {
      "description": "Required parameter of `str_replace` command containing the string in `path` to replace.",
      "type": "string"
    },
    "path": {
      "description": "Absolute path to file or directory, e.g. `/repo/file.py` or `/repo`.",
      "type": "string"
    },
    "view_range": {
      "description": "Optional parameter of `view` command when `path` points to a file. If none is given, the full file is shown. If provided, the file will be shown in the indicated line number range, e.g. [11, 12] will show lines 11 and 12. Indexing at 1 to start. Setting `[start_line, -1]` shows all lines from `start_line` to the end of the file.",
      "items": {
        "type": "integer"
      },
      "type": "array"
    }
  },
  "required": ["command", "path"]
}
```

## 结果

总体而言，升级版 Claude 3.5 Sonnet 在推理、编码与数学能力上优于我们之前的模型以及此前的 SOTA 模型。它也展现出更强的 agent 能力：工具与脚手架有助于把这些能力用到最好。

| 模型 | SWE-bench Verified 分数 |
|------|-------------------------|
| Claude 3.5 Sonnet（新） | 49% |
| 此前 SOTA | 45% |
| Claude 3.5 Sonnet（旧） | 33% |
| Claude 3 Opus | 22% |

以上分数均使用同一 agent 脚手架。

## Agent 行为示例

运行基准时，我们以 SWE-Agent 框架作为 agent 代码基础。在下方日志中，我们把 agent 的文本输出、工具调用与工具响应渲染为 THOUGHT、ACTION 与 OBSERVATION，尽管我们并不约束模型固定顺序。

以下代码块展示 Sonnet 3.5 解决一道 SWE-bench 题的典型过程。

第一块中，你可以看到给模型的初始 prompt 的一部分，`{pr_description}` 已填入 SWE-bench 任务的真实值。重要的是，该任务包含复现步骤，为模型调查问题提供了有价值的起点。

```text
<uploaded_files>
/repo
</uploaded_files>
I've uploaded a python code repository in the directory /repo (not in /tmp/inputs). Consider the following PR description:

<pr_description>
linear_model.RidgeClassifierCV's Parameter store_cv_values issue
#### Description
Parameter store_cv_values error on sklearn.linear_model.RidgeClassifierCV

#### Steps/Code to Reproduce
import numpy as np
from sklearn import linear_model as lm

#test database
n = 100
x = np.random.randn(n, 30)
y = np.random.normal(size = n)

rr = lm.RidgeClassifierCV(alphas = np.arange(0.1, 1000, 0.1), normalize = True,
store_cv_values = True).fit(x, y)

#### Expected Results
Expected to get the usual ridge regression model output, keeping the cross validation predictions as attribute.

#### Actual Results
TypeError: __init__() got an unexpected keyword argument 'store_cv_values'

lm.RidgeClassifierCV actually has no parameter store_cv_values, even though some attributes depends on it.
```

模型先用 Edit Tool 查看仓库结构。模型的文本输出与工具调用参数在 THOUGHT 与 ACTION 下，工具输出的一部分在 OBSERVATION 下：

```text
THOUGHT:
I'll help you implement the changes to satisfy the PR description. Let's follow the steps you outlined.

1. First, let's explore the repo structure:
ACTION (str_replace_editor):
command:
view

path:
/repo

OBSERVATION:
Here's the files and directories up to 2 levels deep in /repo, excluding hidden items:
/repo
/repo/PULL_REQUEST_TEMPLATE.md
/repo/ISSUE_TEMPLATE.md
/repo/sklearn
/repo/sklearn/decomposition
/repo/sklearn/kernel_ridge.py
/repo/sklearn/model_selection
/repo/sklearn/covariance
/repo/sklearn/cluster
/repo/sklearn/base.py
/repo/sklearn/dummy.py
/repo/sklearn/naive_bayes.py
...
```

有了更好的仓库结构理解后，模型用 Edit Tool 创建新脚本，用于复现问题并测试修复：

```text
THOUGHT:
Based on the repository structure, we'll need to modify the Ridge Classifier in the `sklearn/linear_model` directory.

Let's create a script to reproduce the error:
ACTION (str_replace_editor):
command:
create

path:
/repo/reproduce_error.py

file_text:
import numpy as np
from sklearn import linear_model as lm

#test database
n = 100
x = np.random.randn(n, 30)
y = np.random.normal(size = n)

rr = lm.RidgeClassifierCV(alphas=np.arange(0.1, 1000, 0.1), normalize=True,
store_cv_values=True).fit(x, y)

OBSERVATION:
File created successfully at: /repo/reproduce_error.py
```

模型再用 Bash Tool 执行脚本，成功复现任务中的问题：

```text
THOUGHT:
Let's verify that we can reproduce the error:
ACTION (bash):
command:
python3 /repo/reproduce_error.py

OBSERVATION:
Traceback (most recent call last):
  File "/repo/reproduce_error.py", line 10, in <module>
    store_cv_values=True).fit(x, y)
TypeError: __init__() got an unexpected keyword argument 'store_cv_values'
```

此后，模型用 Edit Tool 修改仓库源码，并重跑脚本验证是否解决了问题：

```text
THOUGHT:
The error is reproducible. Looking at the code, I can see that the issue is that while the `RidgeClassifierCV` class inherits from `_BaseRidgeCV`, it fails to pass the `store_cv_values` parameter from its constructor through to the base class constructor.

Let's fix this:
ACTION (str_replace_editor):
command:
str_replace

path:
/repo/sklearn/linear_model/ridge.py

old_str:
def __init__(self, alphas=(0.1, 1.0, 10.0), fit_intercept=True,
             normalize=False, scoring=None, cv=None, class_weight=None):
    super(RidgeClassifierCV, self).__init__(
        alphas=alphas, fit_intercept=fit_intercept, normalize=normalize,
        scoring=scoring, cv=cv)
    self.class_weight = class_weight

new_str:
def __init__(self, alphas=(0.1, 1.0, 10.0), fit_intercept=True,
             normalize=False, scoring=None, cv=None, class_weight=None,
             store_cv_values=False):
    super(RidgeClassifierCV, self).__init__(
        alphas=alphas, fit_intercept=fit_intercept, normalize=normalize,
        scoring=scoring, cv=cv, store_cv_values=store_cv_values)
    self.class_weight = class_weight
```

在本例中，模型工作了 12 步后决定可以提交。任务测试随后成功运行，验证解决方案解决了问题。有些任务模型在提交前超过 100 轮；另一些则一直尝试直到上下文用尽。

对比升级版 Claude 3.5 Sonnet 与更旧模型的尝试，新版更常自我纠正，也更能尝试多种不同方案，而不是反复犯同一错误。

## 挑战

SWE-bench Verified 是很强的评测，但比简单的单轮评测更难运行。以下是我们遇到的一些挑战——其它 AI 开发者可能也会遇到。

**耗时长、token 成本高。** 上面的例子在 12 步内成功完成。但许多成功运行需要模型上百轮才能解决，并消耗 >100k tokens。升级版 Claude 3.5 Sonnet 很「坚韧」：给足时间往往能绕过障碍，但代价可能很高。

**评分。** 检查失败任务时，我们发现有些情况下模型行为正确，但环境搭建有问题，或 install patch 被应用了两次。解决这些系统问题对准确衡量 AI agent 表现至关重要。

**隐藏测试。** 因为模型看不到评分用的测试，它常「以为」成功了，而任务实际失败。部分失败是因为模型在错误抽象层级解决问题（打补丁而非更深重构）。另一些则显得不那么公平：问题解决了，但与原任务的单元测试不完全匹配。

**多模态。** 尽管升级版 Claude 3.5 Sonnet 有出色的视觉与多模态能力，我们并未实现让它查看保存到文件系统的文件或 URL 引用的方式。这使某些任务（尤其 Matplotlib 相关）的调试特别困难，也容易产生模型幻觉。这里对开发者来说有明显的低垂果实——SWE-bench 也已推出聚焦多模态任务的新评测。我们期待开发者很快用 Claude 在该评测上取得更高分数。

升级版 Claude 3.5 Sonnet 在 SWE-bench Verified 上达到 49%，超过此前 SOTA（45%），仅用简单 prompt 与两个通用工具。我们相信，用新 Claude 3.5 Sonnet 构建的开发者会很快找到比我们此处演示更好的方式，进一步提升 SWE-bench 分数。

## 致谢

Erik Schluntz 优化了 SWE-bench agent 并撰写本文。Simon Biggs、Dawn Drain 与 Eric Christiansen 帮助实现基准。Shauna Kravec、Dawn Drain、Felipe Rosso、Nova DasSarma、Ven Chandrasekaran 以及许多其他人，为把 Claude 3.5 Sonnet 训练成擅长 agentic coding 做出了贡献。
