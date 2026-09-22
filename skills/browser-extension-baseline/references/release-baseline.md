# 发布基线

## 公开面

`README.md` 说明用户价值、支持平台、安装、隐私和支持链接。`docs/index.html` 为产品落地页，必须有 canonical、OG、Twitter 和 SoftwareApplication JSON-LD。`docs/privacy.html` 逐项说明运行站点、权限、本地读取与保存、外部传输、遥测、登录/付费内容边界和联系入口。`docs/install.html` 不能把某个版本号写死；优先链接 Releases 页面。

商店后台字段、发布检查表、实际命令和手工冒烟项属于维护材料，放在私有源码仓库或不公开的运维位置；不要放进公开站点、公开 README、隐私页或可被普通用户访问的页面。

## 工程面

`package.json` 至少定义 `validate`、`package`、`release:check` 与组合 `release`。打包脚本从明确的暂存目录创建 ZIP，先验证每个 manifest 引用的本地文件存在。产物校验脚本解压每个 ZIP，验证 manifest 版本和 MV3，并拒绝源码、文档、构建目录、密钥或系统垃圾文件泄露。

`validate.yml` 对 main 与 pull request 执行 `npm ci`（若有依赖）和 `npm run release`。`release.yml` 对 `v*` 标签执行相同命令，上传 ZIP，并用已有对应说明或自动生成说明创建 GitHub Release。使用 `docs/` 的仓库还应在站点部署配置中明确 Pages 的构建来源。

## 每次发布前

检查版本只在一个权威位置修改，manifest 与 package metadata 一致；运行 `npm run release`；检查每个 ZIP 的 manifest、图标、入口页、内容脚本和平台特定字段；手工加载对应包，打开入口页并确认核心功能、登录/订阅边界和控制台无启动错误。发布后确认 Releases 附件、站点下载入口、隐私 URL、canonical 和 GitHub 远程地址一致。
