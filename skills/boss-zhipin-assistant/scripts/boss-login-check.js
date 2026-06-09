#!/usr/bin/env node
import { activePage, DEFAULT_PORT, evaluate, parseArgs, printJson } from './lib.js';

const args = parseArgs();
const client = await activePage(Number(args.port || DEFAULT_PORT));
try {
  const state = await evaluate(client, `(() => {
    const text = document.body?.innerText || '';
    const url = location.href;
    const title = document.title;
    const loginHints = ['登录', '扫码登录', '验证码', '安全验证', '请完成验证'];
    const hasLoginOrVerify = loginHints.some(s => text.includes(s)) && !text.includes('退出登录');
    const hasJobContent = /职位|薪资|立即沟通|继续沟通|Boss直聘|BOSS直聘/i.test(text);
    return {
      url,
      title,
      likelyLoggedIn: hasJobContent && !hasLoginOrVerify,
      needsManualAction: hasLoginOrVerify,
      hints: loginHints.filter(s => text.includes(s)),
      textSample: text.slice(0, 1000)
    };
  })()`);
  printJson(state);
} finally {
  await client.close();
}
