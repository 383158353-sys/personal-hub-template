# Personal Hub 本地操作与跨客户端接入
v1.1。Node.js 18+，无第三方依赖、无网络请求、无后台服务、无新订阅。

## 本地使用
在已有 personal-hub 工作副本，先检查 git status，保留本地未提交改动并安全同步 main（不要 force push / reset）。运行：
- node workflows/test-os.mjs：在隔离临时目录运行真实文件系统测试，不更改正式任务。
- node workflows/os.mjs check：检查任务格式、依赖环与缺失依赖。
- node workflows/os.mjs ready：列可接单任务。
- node workflows/os.mjs show TASK-ID：查看任务与内容 SHA256 版本。
- node workflows/os.mjs create INPUT.json：按 tasks/README 字段创建任务，系统自动分配角色和 queued 状态。
- node workflows/os.mjs move TASK-ID STATE VERSION PATCH.json：合法转换、版本校验、接单者校验及依赖校验。VERSION 取 show 或前一步返回的 SHA256，不是 Git blob SHA。
- node workflows/os.mjs dashboard > hub-dashboard.html：生成本地只读HTML快照，用浏览器打开；不要上传公开网站。PowerShell 可使用 UTF8 输出；若编码异常以 Node 直接写入 UTF8 文件替代重定向。

PATCH 示例字段：claim（真实执行会话标识，非凭据）、next、trigger、evidence、verified_by、verified_at、note、handoff。进入 review 时需提供交付证据；进入 verified 时需验证者、日期和证据；字段检查不等于事实核验。执行者离开 running 前写 waiting 或 review，恢复时检查实际执行状态。若本地锁因崩溃残留，确认没有写进程才手工移除 tasks/.write-lock 空目录；不得自动抢锁。已有 running 卡片如果执行者失联，先核实停机与副作用，再由授权管理者保留原状态与原因、CAS更正为waiting；不要盲重跑。

## 远端 GitHub / ChatGPT 接入
没有本地 Node 时仍可执行同一协议：从最新 main 创建工作分支，合并前审查 PR。读取 main 上对应项目和 tasks 目录，复用任务ID；新增使用 create_file（禁止覆盖）；修改先 fetch_file 得当前 blob SHA，核对状态转换、依赖、claim 与证据，update_file 带 SHA；冲突重读，不能抢占 running；写后 fetch_file 比对实际内容。不以本地 SHA256 替代远端 blob SHA。每次成功写回后检查新解除依赖，仅由实际有能力的会话执行。不能后台运行时写 waiting。未同步本机不得宣称已同步，GitHub主分支是正式状态。

## 客户端验收
- ChatGPT：检查当前会话 GitHub 读写；其他聊天逐个测试，不能保证自动读取。
- Codex/Cursor：读取已有全局入口与 personal-manager；同步工作副本及已安装副本；执行隔离测试、读取同一任务卡；不得重复安装或覆盖本机修改。
- 日程协调者：保持唯一日程统筹，读取该规范、对照真实既有任务；验证一项授权测试任务的交接、状态与证据回写；不创建额外提醒。
- Mac/Windows：分别验证Node版本、仓库权限、当前分支及本地看板；无环境时不假称接入。
- 自动化：复用已启用调度；事件触发由实际执行器调用，不靠Markdown自动运行。此版本不启动常驻进程，不新增付费API，不把私有任务暴露给公共网页。
