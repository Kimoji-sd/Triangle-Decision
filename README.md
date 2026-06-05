# 三角会（Triangle Decision）

帮助用户做决策的聊天式 Web App。三个有着不同人格的可爱动物 agent 在群聊界面中讨论用户的决策问题，最后以投票形式给出建议。

## Agent 阵容


| Agent | 动物     | 人格   |
| ----- | ------ | ---- |
| 奥利    | 🦉 猫头鹰 | 理性分析 |
| 米菲    | 🐰 兔子  | 感性直觉 |
| 刺刺    | 🦔 刺猬  | 风险预警 |


## 技术栈

- React 18 + TypeScript
- Tailwind CSS
- Framer Motion（动画）
- Vite（构建工具）

## 快速开始

```bash
cd triangle-decision
npm install
npm run dev
```

浏览器访问 [https://triangle-decision.vercel.app/](https://triangle-decision.vercel.app/)

## 功能

- 日常 / 人生两种决策模式
- 打字机效果逐条回放 agent 发言
- 每轮暂停，支持用户插话
- 投票动画（聚光灯 → 举牌 → 计票条）
- 平票时用户投决定性一票

## 测试用例

1. 输入「中午吃什么」→ 日常模式 → 2 轮讨论 → 投票
2. 输入「要不要换工作」→ 人生模式 → 3 轮讨论 → 投票
3. 讨论中点击「我要插话」→ 补充观点后继续

## 后续计划

- FastAPI 后端 API
- 真实 LLM 集成
- 部署上线

