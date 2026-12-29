<div align="center">

# 🏛️ 精创405竞赛工作室门户网站
### Jingchuang 405 Studio Portal · 工作室门户 + 内容管理系统

![Node.js](https://img.shields.io/badge/Backend-Node.js%20%2B%20Express%205-339933)
![React](https://img.shields.io/badge/Frontend-React%2019%20%2B%20Vite-61dafb)
![Session](https://img.shields.io/badge/Auth-express--session%20%2B%20bcrypt-orange)
![JSON](https://img.shields.io/badge/Storage-JSON-lightgrey)

**一个工作室的数字门户：赛事资讯、竞赛成果、成员风采，一站式展示与管理。**

</div>

---

## ✨ 项目简介

精创405竞赛工作室门户网站是为北京建筑大学精创405竞赛工作室打造的 **官方门户与内容管理平台**。前台集中展示学习路线教程、资讯动态、竞赛成果与成员信息；管理员通过后台即可维护全部内容，无需改动代码。

后端基于 **Node.js + Express 5**，以轻量 JSON 文件存储数据；前端包含 **React 19 + Vite** 单页应用，并保留早期原生 HTML / CSS / JavaScript 页面。

> **English:** Portal and content-management website for the Jingchuang 405 competition studio. Node.js + Express 5 backend with a JSON-file database, bcrypt password hashing and express-session admin authentication; React 19 + Vite frontend plus legacy static pages. In this public copy, secrets and default admin credentials are configured via environment variables, and member records are fictional sample data.

## 🖼️ 项目展示与效果截图

### 门户网站首页

![高校学科竞赛团队管理与 AI Agent 平台首页](docs/assets/portal_home.png)

### 团队成员

![团队成员展示页面与竞赛助手入口](docs/assets/portal_members.png)

### 管理员后台登录

![管理员后台登录页面与竞赛助手入口](docs/assets/portal_admin.png)

## 🚀 核心亮点

- 🏠 **门户展示**：首页、关于、成员、竞赛成果 / 奖项、新闻列表与详情、项目、教程、联系我们。
- 🔍 **便捷检索**：成员搜索、奖项多维筛选、竞赛倒计时。
- 🧑‍💼 **一体化管理后台**：成员、竞赛与奖项、新闻、知识产权、留言、倒计时等内容的增删改。
- ✍️ **富文本新闻编辑**：支持图文混排的新闻内容。
- 🔐 **安全的管理员认证**：bcrypt 密码哈希、express-session 会话管理、接口权限中间件。
- 🖼️ **图片上传**：基于 Multer 的上传处理。
- ⚙️ **安全的配置方式**：Session 密钥与初始管理员账号通过环境变量提供，缺少配置时拒绝启动。

## 🛠️ 技术栈

| 部分 | 技术 |
|---|---|
| 后端 | Node.js、Express 5、express-session、bcrypt、Multer、CORS |
| 数据存储 | JSON 文件（`data/database.json`） |
| 前端 | React 19、React Router、Vite；部分页面为原生 HTML / CSS / JavaScript |


## 🤖 本地开源模型 Agent 评测

竞赛网站 Agent 的本地推理默认模型升级为 **Qwen3-8B**（Q4_K_M 量化）。启动时校验权重 SHA-256：

```text
d98cdcbd03e17ce47681435b5150e34c1417f50b5c0019dd560e4882c5745785
```

推理后端按环境自动选择 GPU 或 CPU；可通过 `--1.7b` 切换到 Qwen3-1.7B，通过 `--small` 切换到 Qwen2.5-0.5B-Instruct。

同一组 5 道题目上，Qwen3-8B 的 5 题状态均为 `ok`（5/5）。

| 题号 | 状态 | 生成 token 数 | 耗时 |
|---:|---|---:|---:|
| 1 | ok | 172 | 7016 ms |
| 2 | ok | 195 | 8871 ms |
| 3 | ok | 183 | 6557 ms |
| 4 | ok | 162 | 4885 ms |
| 5 | ok | 342 | 4461 ms |

| 本地模型 | 角色 | 同题结果 |
|---|---|---|
| Qwen2.5-0.5B-Instruct | `--small` 回退 | 既有对照模型 |
| Qwen3-1.7B | `--1.7b` 回退 | 既有对照模型 |
| **Qwen3-8B** | **默认模型** | **5/5 通过；生成 172 / 195 / 183 / 162 / 342 tokens；耗时 7016 / 8871 / 6557 / 4885 / 4461 ms** |

Qwen3-8B 的回答能够给出更具体的工具链步骤、验证方法和验收用例，并准确命中竞赛记录类查询。上表耗时为本地 CPU 推理。

## 📁 目录结构

```text
.
├── docs/assets/              # 项目展示与效果截图
├── server.js              # Express 服务与 API
├── agent.js               # 竞赛助手 Agent：工具路由、站内检索、模型调用与接口挂载
├── local-ai.js            # 本地 llama.cpp 模型服务启动（默认 Qwen3-8B，可切换 --1.7b / --small）
├── local-ai.cmd           # Windows 启动本地模型与演示站点
├── demo.js / demo.cmd     # 本机演示模式（临时数据，仅监听 127.0.0.1）
├── compare-local.js       # 本地模型同题对比评测
├── evaluate.js            # 固定规则评测
├── Qwen2.5-0.5B-Instruct.json / Qwen3-1.7B.json / Qwen3-8B.json   # 三模型同题评测结果
├── local-evaluation.json  # 固定规则评测结果
├── agent.test.js / agent-extra.test.js / integration.test.js   # Agent 与站点测试
├── Agent设计说明.md        # 竞赛助手设计说明
├── data/database.json     # 数据文件（公开版本为虚构示例数据）
├── client/                # React 前端源码（Vite）
├── public/
│   ├── css/ js/ fragments/ img/   # 早期原生页面的静态资源
│   └── dist/              # React 构建输出（构建后生成，不入库）
├── scripts/               # 构建辅助脚本
├── 启动网站.bat            # Windows 一键安装、构建并启动
├── .env.example           # 环境变量示例
├── 项目详细报告.md
└── IMPROVEMENTS.md
```

## ⚡ 快速开始

需要 Node.js 18 或更高版本。

```bash
npm install
cp .env.example .env      # 填写 SESSION_SECRET、ADMIN_USERNAME、ADMIN_PASSWORD
npm run build:client
npm start
```

- `SESSION_SECRET`：至少 32 个字符的随机字符串。生成方法：
  `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
- `ADMIN_USERNAME` / `ADMIN_PASSWORD`：初始管理员账号，密码至少 8 位。仅在数据库中还没有管理员时使用，创建后以 bcrypt 哈希保存。

Windows 下也可以双击 `启动网站.bat`（同样需要先配置 `.env`）。

访问 `http://localhost:3000/`，管理后台登录页为 `http://localhost:3000/admin/login`。

## 🧪 示例数据

公开版本中，`data/database.json` 的成员列表为虚构的示例记录，管理员列表为空。竞赛与奖项保留名称、级别和年份，获奖队伍成员姓名与证书图片已移除；知识产权条目的作者为示例文本；新闻为示例公告。上传目录 `public/uploads/` 未包含在仓库中。

## 📄 许可证

`package.json` 中声明为 ISC。
