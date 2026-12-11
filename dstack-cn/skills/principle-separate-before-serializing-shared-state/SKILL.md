---
name: principle-separate-before-serializing-shared-state
description: "多个并发执行单元可能同时写入同一文件、分支、缓存键或状态对象时适用。优先消除状态共享；唯有当单一共享写入者属于系统硬性不变式时，才在结构上引入串行化。"
license: MIT
---

# 先隔离再解耦共享状态（Separate Before Serializing Shared State）

并发执行单元可能写同一个文件、分支、键或对象时，先问一句：它们要的是同一个共享对象，还是各自在发布互不相干的事实？默认给每个执行单元自己的文件、键、分支或状态目录，只在读状态的地方合并。两个 worker 往同一个 `state.json` 里各写自己的字段，照样是共享写入。

只有一个共享写入目标确实是硬不变式时，才在结构上串行化访问（锁文件、单一写入者、分阶段执行、compare-and-swap）。写在文档里的指示不是并发控制，“我们需要加个锁”本身就是该先查一查的坏味道。