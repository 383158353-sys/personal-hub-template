# 统一任务索引 v1
这是 日程协调者 统筹的跨项目任务索引，不是第二套课表或提醒系统。项目原始待办、成果和正式状态仍在各自项目主位置；只为需要跨会话交接、依赖、验收的事项建立轻量任务卡，不批量复制历史。

## 使用
每项任务一个 tasks/<id>.json 文件。先查项目与已有任务，复用 ID 避免重复。ID 建议为英文项目短名-日期-短名，发生碰撞先重读；写入前取最新 SHA，冲突合并，提交后读回。只记录去敏摘要和指向正式资料的链接，不上传原始聊天或秘密。

字段示例（合成数据，不是实际任务）：
```json
{
  "id":"example-20261126-review",
  "goal":"核对一个合成示例",
  "project":"示例项目",
  "domain":"general",
  "owner":"manager",
  "state":"queued",
  "priority":"normal",
  "next":"检查示例",
  "acceptance":"记录检查结果",
  "source":"合成示例，不作为真实待办",
  "updated":"2026-11-26",
  "due":null,
  "depends":[],
  "evidence":[]
}
```
domain: general / research / learning / creative / software / radar。旧值 english、school、life、system 继续支持。详见[职责表](../agents/README.md)。
priority: high / normal / low，由 日程协调者 结合正式目标协调，不因 AI 建议擅造 DDL。due 非空时须有 due_source（用户或官方确认及来源）；waiting 须有 trigger（等待对象、触发条件和行动）；verified 须有 evidence、verified_by、verified_at。evidence 是核查链接或可复现测试/用户确认摘要，不能以字段存在替代事实核验。
状态：queued → running → review → verified；等待可转 waiting，条件满足后 queued/running；review 失败返回 running；可撤销未完成事项；已验证/取消终态若需重开建立关联新卡。未满足依赖（包含缺失卡）不可开始执行。running 只用于实际正在执行的工作，不表示后台运行或其他客户端已接单。
命令：仓库根目录运行 node workflows/task-cli.mjs selftest 或 node workflows/task-cli.mjs check 或 node workflows/task-cli.mjs ready。只读检查，不会执行任务、创建提醒或写入仓库。新会话先按 AGENTS.md 读取上下文。

## v1.1 操作入口
旧 task-cli.mjs 仍为只读兼容入口。新增 os.mjs 支持 create / show / move / dashboard，使用 SHA256 内容版本、本地写锁和原子替换；远端依然使用 GitHub blob SHA。运行任务须有实际 claim，review 需交付证据，跨会话交接须保存下一步与阻塞。参见 [操作手册](../workflows/README.md)。不要提交本地看板或临时文件。
