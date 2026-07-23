# ChatGPT 桌面端：个人号 ↔ 公司中转（api.shu.cool）

用于在 **ChatGPT macOS 桌面端**（bundle id: `com.openai.codex`）之间切换：

- `official`：自己的 ChatGPT 登录态
- `shu`：公司 Sub2API 中转 `https://api.shu.cool/v1`

## Mac mini 上安装（一次）

1. 等 iCloud 同步完本目录。
2. 终端执行：

```bash
bash ~/Library/Mobile\ Documents/com~apple~CloudDocs/configs/chatgpt-provider/install.sh
```

3. 写入公司 API Key（单行，不要引号；用后台 `openai_1` 分组那把，不要用 deepseekonly）：

```bash
umask 077
print -r -- 'sk-你的密钥' > ~/.codex/chatgpt-switch/shu.key
chmod 600 ~/.codex/chatgpt-switch/shu.key
```

4. 先用个人 ChatGPT 账号登录一次桌面端（脚本会备份 `~/.codex/auth.json`）。
5. 新开一个终端（或 `source ~/.zshrc`），然后：

```bash
chatgpt-provider shu        # 切到公司中转
chatgpt-provider official   # 切回自己的号
chatgpt-provider status     # 查看当前状态
```

## 日常使用

配置写在 `~/.codex/config.toml` 顶部托管块里，**从 Dock 打开 ChatGPT 也会生效**。

切换后一般会自动重启 ChatGPT；如果不想重启：

```bash
chatgpt-provider shu --no-restart
chatgpt-provider official --no-restart
```

然后自己完全退出再打开 ChatGPT。

## 它改了什么

| 路径 | 作用 |
| --- | --- |
| `~/.codex/chatgpt-provider` | 切换脚本 |
| `~/.codex/chatgpt-switch/shu.key` | 公司 API Key（本机私有，不要提交/同步密钥文件） |
| `~/.codex/chatgpt-switch/auth.official.json` | 个人 ChatGPT 登录备份 |
| `~/.codex/auth.json` | 当前生效的登录态（official=ChatGPT OAuth / shu=API Key） |
| `~/.codex/config.toml` | 顶部 `# >>> chatgpt-provider` 托管块 |

`shu` 模式托管块核心内容：

```toml
openai_base_url = "https://api.shu.cool/v1"
preferred_auth_method = "apikey"
model_provider = "shu"

[model_providers.shu]
name = "shu cool"
base_url = "https://api.shu.cool/v1"
wire_api = "responses"
requires_openai_auth = true
```

模型名直接用 OpenAI 官方 ID（如 `gpt-5.6-terra`），后台一般不单独下发模型列表。

## 自检

```bash
chatgpt-provider status
codex doctor | rg -i 'provider|base url|shu|openai API base'
```

正常时 `shu` 模式应看到类似：

- `model provider = shu`
- `https://api.shu.cool/v1 reachable`

## 注意

- **不要**把 `shu.key` / `auth.*.json` 拷进 iCloud；本目录只同步脚本和说明。
- 若报错仍指向 `https://api.openai.com/...`，多半是 `config.toml` 托管块没在文件顶部（脚本已处理；不要手改嵌进别的 `[table]` 里）。
- `deepseekonly` 分组的 Key 不能拿来测 OpenAI/ChatGPT 稳定性。
