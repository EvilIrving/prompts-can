常用场景

  | 场景          | 推荐                         |
  |-------------|----------------------------|
  | 快速临时分享文件    | python -m http.server      |
  | 开发 API/前端项目 | Flask 或 FastAPI            |
  | Django 项目开发 | python manage.py runserver |
  | 生产环境        | Nginx + uWSGI/Gunicorn     |

  最简单的方式就是 python3 -m http.server，无需任何依赖。
 下面按你给出的「yt-dlp 字幕下载指南」风格，整理一份 **「Python 环境管理 & 常用命令速查表」**，直接复制即可保存。  

--------------------------------------------------

# Python 环境管理速查表

## 安装与升级

```bash
# macOS 一键安装/升级（Homebrew）
brew install python                # 首次安装
brew upgrade python                # 后续升级
 
# pip 自身升级
python3 -m pip install -U pip
```

## 版本切换

```bash
# 查看全部已装版本
brew list | grep python
ls -l $(brew --prefix)/bin/python*
 
# 永久默认（zsh）
echo 'export PATH="$(brew --prefix)/bin:$PATH"' >> ~/.zshrc && source ~/.zshrc
```

## 虚拟环境

```bash
# 创建
python3 -m venv .venv              # 目录名随意

# 激活
source .venv/bin/activate          # macOS / Linux
.venv\Scripts\activate             # Windows

# 退出
deactivate

# 一键清理
rm -rf .venv
```

## 依赖管理

```bash
# 生成锁文件
pip freeze > requirements.txt

# 按锁文件安装
pip install -r requirements.txt

# 只装二进制轮（避免编译）
pip install --only-binary=all -r requirements.txt
```

## 常用一行命令

| 场景 | 命令 |
|------|------|
| 查看当前解释器 | `which python3` |
| 查看版本号 | `python3 -V` |
| 查看 pip 路径 | `python3 -m pip --version` |
| 查看已装包 | `pip list` |
| 查看包信息 | `pip show 包名` |
| 升级指定包 | `pip install -U 包名` |
| 卸载包 | `pip uninstall 包名` |
| 清理未用依赖 | `pip autoremove`（需 `pip install pip-autoremove`） |
  