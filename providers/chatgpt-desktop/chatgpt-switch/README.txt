把公司 api.shu.cool 的 API Key 写入本目录 shu.key（单行，不要引号）:

  umask 077
  print -r -- 'sk-你的密钥' > ~/.codex/chatgpt-switch/shu.key

然后:

  chatgpt-provider shu        # 切到中转
  chatgpt-provider official   # 切回自己的 ChatGPT 号
  chatgpt-provider status
