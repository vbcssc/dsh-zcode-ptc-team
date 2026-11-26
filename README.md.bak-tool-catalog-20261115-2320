# dsh-zcode-ptc-team

`dsh-zcode-ptc` 的**单通道**版本：呈现方式、persona、`zcode-*` 行为插件原样继承，唯一
差别是**委派只剩一条路**——`subagent` 系列工具在本 preset 里全部关闭，分派工作只能用 Agent
Team 的 `spawn_teammate`。

## 为什么要它

`dsh-zcode-ptc` 同时挂着两套委派机制：`subagent` / `subagent_fork` /
`subagent_explore` / `subagent_general`，以及 Agent Team 的 `spawn_teammate`。两者都能
把工作交出去，但记账方式不同——

* 子代理按 **UUID 寻址**，只能和直接父/直接子说话（消息拓扑是树），没有共享任务板；委派时
  可指定 `agent_preset` 与独立模型。
* Team 成员按**名字寻址**，同一 Team 内任意成员可互相 `send_message`（全连接），有
  `team_task_*` 任务板与 `wait_agent`，名册写进 Lead 的会话日志，重启后能重建；但只有 Lead
  能建人，且不能给成员指定 preset 或模型。

注意两者**共用同一个执行引擎**：`TeamService` 的 `inject` 里就有 `subagents`，
`spawn_teammate` 最终调 `ctx.subagents.startActivation()`。不是两套运行时，是同一引擎上的
两套编排层。也正因为如此，"子代理一次性、Team 持久"是错的——`spawn` provider 有
`prepareContinuable()`，子代理 idle 后同样能被 `send_message` 唤起、能冷恢复；只有
`codex`/`claude-code` 这类没有该能力的外部后端才真的不能再续。

两套并存时，模型没有依据在它们之间选，实测会退化成"用第一个想起来的那个"，而 persona
里关于委派的长段落只讲子代理，等于默许了那个选择。

这个 preset 把选择消掉：只剩 Team。

## 它做了什么

相对 `dsh-zcode-ptc` 三处改动。前两处由生成器写进 `cordis.patch.yml`，第三处是一个插件
行加它自己的源码：

**1. 六行委派工具被门控**（`disabled: true`，行仍在，只是不挂载）

| 行 | 原本提供 |
|---|---|
| `tool-subagent-control` | `send_message`、`interrupt_agent`（**Team 行也注册这两个名字**） |
| `tool-subagent-list-agents` | `list_agents`（**Team 行也注册**） |
| `tool-subagent` | `subagent` |
| `tool-subagent-fork` | `subagent_fork` |
| `tool-subagent-zcode-explore` | `subagent_explore` |
| `tool-subagent-zcode-general` | `subagent_general` |

前两行必须一起关：`tool-agent-team` 自己注册 `send_message` / `interrupt_agent` /
`list_agents`，同名重复注册在加载时抛异常。

**2. persona 的 `# Delegation` 正文被替换**

原文有八段，逐条讲 `subagent_explore` 与 `subagent_general` 怎么分流、brief 要写什么。这
四类工具在本组合里都不存在，留着它就是提示词里关于委派的最长一段在描述一个没有的能力。
替换成 `text/persona-delegation.md`：说明四个工具**不在组合里**，工作只从 Agent Team 走，
并把 brief 要求指回上一节。

字面量那句「`subagent` 的名字在别处还会出现」必须留着——PTC 引导段（`# Calling tools`）
原文就用 `subagent` 举例说明"只读作选哪个工具，不是怎么调"，改它就得改继承来的那段。

**3. ~~新增 `src/brief.js`（`zcode-ptc-team:brief` 段）~~ —— 已撤（2026-11-09）**

下面这段描述的是撤掉之前的设计。段落文本已移交给 `dsh-agent-team-tools`：它通过 `activePresets`
把 `team:formation` 与 `team:brief` 只发给 `zcode-ptc-team`，本包再挂一份就是同一条规则的第二处。
本包现在只贡献组合（门控、身份、persona 替换），不贡献提示词段落。

`zcode-ptc:team` 讲了名册从只有 Lead 开始、以及怎么建人，但没讲一个 teammate 的 `prompt`
里必须有什么。成员的 brief 写漏了，失败方式和子代理不同：它看不到上下文，纠错要等任务
交出坏结果之后。

这段讲四要点（目标与路径、验收条件、约束、汇报节奏），并重点展开第四条：**边干边报**。
理由不是礼貌，是时序——晚到的事实改不了已经建立在它上面的计划；这一点双向成立，Lead
也要在前提变化时立刻 `send_message` 成员，而不是等它的结果。同时明确排除"进度流水账"
（只说还在干活、不说发现了什么），否则「多汇报」会退化成噪声。

这段 Lead 和 teammate **都会读到**（子继承父 preset 的段落），所以措辞必须对称，不能写成
"你指示它汇报"。

**Team 工具行**：本预设的子列表末尾挂 `- id: agent-team-tools` / `name: 'dsh-agent-team-tools'`，
把九个 Team 工具与四段提示词装进这个 Agent 的作用域；`check-patch` 里有一条 "the Team tool row is
mounted by this preset" 守着它。运行时（`agent-team`）与面板（`ui-agent-team`）由
`dsh-agent-team-tools` 的 bundle 在 profile 级插入——那是进程级服务，进预设会变成每个 Agent
一份名册，Lead 与队友就互相看不见了。


## 装配结果

模型直接调用 `run_code`，其余工具在程序内以 `await tools.<name>(args)` 触达。委派只剩：

```ts
const { member } = await tools.spawn_teammate({
  name: 'parser-fix',
  description: '修 tokenizer 的 CRLF 处理',
  prompt: '……完整 brief……',
  context: 'fresh',
})
await tools.send_message({ target: 'parser-fix', message: '第 3 步的路径变了' })
await tools.wait_agent({ target: 'parser-fix' })
```

`spawn_teammate` 在 `run_code` 里返回 `{ member: { target, role, status, ... } }`，成员立刻
出现在 `list_agents` 里。已在实机验证（见「验证」）。

## 不挂 Team 运行时的时候

本包**不挂载** `agent-team` / `tool-agent-team` / `ui-agent-team`。它们来自
`@deepseek-ai/dsh-experimental-agent-team-profile`，由 profile 以 bundle 形式选择；在这里重
述一遍会在已选该 bundle 的 profile 里注册第二个 `agentTeams` 服务。

所以本 preset 的委派能力取决于 profile。提示词对此**如实陈述**而不是许诺：

* persona 的替换正文指向"上一节"，而上一节（`zcode-ptc:team`，继承自
  `dsh-zcode-ptc`）在没有 Team 运行时时说的是「本部署没有任何委派机制，工作是你自己的」。

门控读服务而不是 `tools.get('spawn_teammate', scope)`：PTC 下可见视图只剩 `run_code`，
按工具可见性写的门控在这里恒为假。

## 保留的东西

`tool-workflow` 与 `workflow-ptc` **仍然启用**。它们驱动 `subagents` provider 服务，不经过
上面六行工具，因此在本 preset 里仍可运行 workflow。这是刻意的边界：本包的承诺是"委派工具
只剩 `spawn_teammate`"，不是"进程内不能再起任何并行执行"。`scripts/.verify-home` 之外没有
代码依赖这一点。

## 安装

```sh
dsh plugin --profile desktop add file:D:/docker_and_big_models/开源仓库-分析区/dsh-zcode-ptc-team
```

装进 `desktop` 而不是 `web`：本机只有 `desktop` profile 的 `bundles` 里选了
`@deepseek-ai/dsh-experimental-agent-team-profile`。装进没选该 bundle 的 profile，preset 仍
会出现，但委派能力为零，提示词会如实说没有。

进界面后在预设菜单选 **「ZCode PTC Team 模式」**。

前置条件同 `dsh-zcode-ptc`：profile 需已挂 PTC 运行时（`@deepseek-ai/dsh-base` 自带
TypeScript 后端；`ptc-runtime-python` 在 win32 上构造即抛，本机不可用）。

## 生成，不要手改

`cordis.patch.yml` 由 `scripts/make-preset.mjs` 生成，**唯一写入者**：

```sh
npm run preset
```

生成器复用 `dsh-zcode-ptc` 的 `render`（它又复用 `dsh-zcode` 的），只在其输出上做三件事：

1. 按 id 给六行加 `disabled: true`；
2. 把 preset 身份换成 `zcode-ptc-team`；
3. ~~追加自己的 `zcode-ptc-team-brief` 行~~ —— 已撤，本包不再挂任何提示词行。

因此 `dsh-zcode` 与 `dsh-zcode-ptc` 的断言（persona 替换只动 `prefix:` 行、shell 门只动
`disabled:` 行、loader tag 数不变、顶层行 id 不变）仍然全部执行，不必在这里重述第三遍。

**为什么行是门控而不是删除**：删掉会让子列表与 standard 的差异变得无法与上游漂移区分，
一个改名或新增委派行的 dsh 版本会留下陈旧列表，而生成器继续报成功。门控保留行，id 集合
断言仍能抓住漂移。`disabled: true` 也正是 `dsh-zcode` 对 `tool-schedule` 用的形式。

**为什么门控在渲染之后**：两行具名子代理不在 standard 的子列表里，是 `dsh-zcode` 渲染时
插入的。前置门控得先复现插入顺序、再把结果交回给会再插一次的那个 render。

## 验证

```sh
npm run check    # 21 项：门控位置、provider 行未被门控、身份重贴、无提示词行残留、
                 #       persona 正文替换、再生成字节一致。任何机器可跑
npm run verify   # 真装真起，读活注册表（需要磁盘上可解析的 dsh 安装）
```

`npm run check` 在**任何**机器上都能跑，只读文件与源码。
`npm run verify` 需要能 `discoverInstallAnchor()` 定位到磁盘上的 dsh 包；本机 dsh 跑在
`app.asar` 里，该脚本在这里会直接抛 `cannot locate the dsh installation`——不是本包的缺陷，
`dsh-zcode-ptc` 的同名脚本在本机同样抛。

本机实际做过的端到端验证（临时 profile + 真实 Web UI + 读会话日志）：

* preset 出现在预设菜单，选中后 `agent-preset/selected` 记录 `zcode-ptc-team`；
* `request/header.tools` 只有 `run_code`；
* 提示词 `interface ToolArgsMap` 里有 `spawn_teammate` / `send_message` / `list_agents` /
  `wait_agent` / `interrupt_agent` / `team_task_*`，无 `subagent` / `subagent_fork` /
  `subagent_explore` / `subagent_general`；
* `await tools.subagent({prompt:"x"})` 抛 `TypeError: tools.subagent is not a function`；
* `await tools.spawn_teammate({...})` 返回成员，`list_agents` 从 1 人变 2 人，成员回完
  `ok` 后状态转 `inactive`。

## 已知坑（实测）

* **PTC 下不要问模型"你有哪些工具"**。它只看得到静态 `functions` 数组（永远只有
  `run_code`），会断言 `spawn_teammate` 不存在，而实际上 `tools` 对象上有。这是 PTC 的固有
  表现，不是本包的缺陷——本会话实测出现过一次误判，随后被同会话的功能探针推翻。
* `dsh --patch` 必须用 `=` 形式（`--patch=<path>`），空格形式报 `unknown option`。
* Windows 上给 profile 建 `node_modules` 链接要用 `cmd /c mklink /J`；`ln -s` 静默不生效。
  在 Git Bash 里还要 `MSYS2_ARG_CONV_EXCL=*`，否则反斜杠参数被当成路径改写。
