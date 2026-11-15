# 安装

## 装进哪个 profile

**`desktop`**。本机只有
`C:\Users\Administrator\.dsh\profiles\desktop\package.json` 的 `dsh.profile.bundles`
里选了 `@deepseek-ai/dsh-experimental-agent-team-profile`。

本 preset **不挂载** Team 运行时（`agent-team` / `tool-agent-team`），它只把六行子代理工具
门控掉、把 persona 的委派段换掉。装在没选该 bundle 的 profile 上，preset 仍会出现、仍可选，
但没有 `spawn_teammate`，提示词会如实说明本部署没有委派机制。

```sh
dsh plugin --profile desktop add file:/D:/docker_and_big_models/开源仓库-分析区/dsh-zcode-ptc-team
```

`file:` 后面的路径用正斜杠；盘符大写不敏感。

## 手动安装

`dsh plugin add` 不可用时（例如目标是桌面应用自己的 profile，会被拒绝），两步手工做同
样的事：

**1. 让 profile 能解析到包。** 在本机，兄弟 bundle（`dsh-zcode`、`dsh-zcode-ptc`）都是以
junction 形式挂在 profile 的 `node_modules` 里的，本包照做：

```bat
cd %USERPROFILE%\.dsh\profiles\desktop
MSYS2_ARG_CONV_EXCL=* cmd /c "mklink /J node_modules\dsh-zcode-ptc-team D:\docker_and_big_models\开源仓库-分析区\dsh-zcode-ptc-team"
```

Git Bash 里必须带 `MSYS2_ARG_CONV_EXCL=*`，否则 `node_modules\...` 的反斜杠参数会被当成
路径改写。也不要用 `ln -s`——在本机它静默不生成任何东西。

**2. 把包名加进 `bundles`。** 编辑 `~/.dsh/profiles/desktop/package.json`：

```json
{
  "dsh": {
    "profile": {
      "bundles": [
        "…现有条目…",
        "dsh-zcode-ptc",
        "dsh-zcode-ptc-team",
        "@deepseek-ai/dsh-experimental-agent-team-profile"
      ]
    }
  }
}
```

顺序有依赖：`dsh-zcode-ptc-team` 生成时读的是 `dsh-zcode` 与 `dsh-zcode-ptc` 的行，运行
时也复用它们的插件行，所以必须排在两者之后。Team bundle 也必须在——它提供
`spawn_teammate`。

## 确认装上了

```sh
dsh --profile desktop --dump-config | grep -n "zcode-ptc-team"
```

应看到两条（提示词行已撤，Team 文字由 `dsh-agent-team-tools` 提供）：

```
    - id: preset-zcode-ptc-team
          - id: zcode-ptc-team
```

再确认六个门控在位：

```sh
dsh --profile desktop --dump-config | grep -A2 "id: tool-subagent" | grep -c "disabled: true"
```

应为 `6`。

## 使用

启动 dsh，新建会话，点输入框上方的模式按钮，选 **「ZCode PTC Team 模式」**。

可选性可以先用一条不调工具的消息确认：让模型复述它的委派选项。注意 PTC 下模型只看得到
静态 `functions` 数组（永远只有 `run_code`），**不要**问"你有哪些工具"——它会断言
`spawn_teammate` 不存在。要验证就用功能探针，让它真的在 `run_code` 里调。

## 卸载

删掉 `bundles` 里那一行、删掉 junction 即可。本包不写 profile 的 `cordis.patch.yml`——
它的 patch 只以 bundle 形式参与组合，profile 那层的 patch 完全没被本包动过。
