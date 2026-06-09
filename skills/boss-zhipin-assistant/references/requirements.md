# Boss 直聘半自动投递助手需求

## 目标

构建一个本地运行的、可复用的 agent skill，用 Chrome DevTools Protocol 连接真实 Chrome，辅助用户在 Boss 直聘上筛选职位、生成打招呼语、准备投递，并在关键动作前要求用户确认。

## 非目标与边界

- 不绕过验证码、人机验证、登录验证或平台风控。
- 不做无人值守的大规模批量投递。
- 不抓取或保存非必要个人隐私数据。
- 不自动点击最终发送，除非用户显式使用脚本的 `--send` 参数。
- 遇到验证码、登录、异常弹窗时暂停，让用户手动接管。

## 使用场景

1. 用户启动带远程调试端口的 Chrome。
2. 用户手动登录 Boss 直聘。
3. agent 读取当前职位搜索页，提取职位列表。
4. agent 根据用户简历、偏好、黑名单、薪资/地点要求筛选。
5. agent 生成自然、不像群发的打招呼语。
6. 用户确认候选职位和话术。
7. agent 打开职位页，准备点击“立即沟通/继续沟通”等按钮。
8. 如需发送消息，默认停在发送前；用户可手动发送或显式授权脚本发送。
9. 记录已处理职位，避免重复。

## 本地数据

默认目录：`~/.boss-zhipin-agent/`

- `chrome-profile/`：专用 Chrome profile，用户首次手动登录后复用 cookies/localStorage。
- `applications.jsonl`：已处理/已投递记录。
- `screenshots/`：截图输出目录。
- `preferences.json`：可选偏好配置。

## 偏好配置示例

```json
{
  "target_titles": ["AI Engineer", "Agent Engineer", "全栈工程师", "前端工程师"],
  "locations": ["上海", "杭州", "北京", "远程"],
  "must_have": ["TypeScript", "Python", "LLM"],
  "nice_to_have": ["Agent", "MCP", "Chrome DevTools Protocol", "React"],
  "exclude_keywords": ["外包", "驻场", "销售", "电话销售"],
  "blacklist_companies": [],
  "salary_min_k": 25,
  "resume_summary": "简短写你的背景：例如 5 年前端/全栈，做过 LLM agent、浏览器自动化、React/Node/Python。"
}
```

## 成功标准

- 能启动一个带 `:9222` 远程调试端口的 Chrome。
- 能复用专用 profile 的登录态。
- 能读取当前 Boss 搜索页并输出 JSON 职位列表。
- 能截图当前页面。
- 能检测明显登录/验证码状态并提示人工接管。
- 能记录已处理职位并避免重复。
- 能以 dry-run 方式展示将要点击/填写的动作。
- 只有用户显式确认时才执行投递相关动作。
