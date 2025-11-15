# 开发环境设置指南

本指南帮助你快速设置开发环境来贡献代码或使用此项目。

## 前置要求

- **Node.js** 18.0 或更高版本
- **Git** (用于克隆仓库)
- **文本编辑器** (推荐 VS Code)

## 快速开始

### 1. 克隆仓库

```bash
git clone <repository-url>
cd http-range-zip-reader
```

### 2. 验证安装

项目**零依赖**，无需运行 `npm install`！直接运行测试：

```bash
npm test
```

### 3. 运行示例

```bash
# 在线示例（需要网络连接）
npm start

# 或指定 URL
npm start https://example.com/file.zip

# 本地测试
npm run example:local test.zip
```

## 推荐的 Node.js 集成开发环境

### 1. VS Code（强烈推荐）

最流行的 JavaScript/Node.js 开发环境。

#### 安装 VS Code

- 下载: https://code.visualstudio.com/
- 或使用包管理器:
  ```bash
  # macOS
  brew install --cask visual-studio-code

  # Ubuntu/Debian
  sudo snap install code --classic

  # Windows
  winget install Microsoft.VisualStudioCode
  ```

#### 推荐的 VS Code 扩展

在 VS Code 中安装以下扩展：

1. **ESLint** (`dbaeumer.vscode-eslint`)
   - JavaScript 代码检查

2. **Prettier** (`esbenp.prettier-vscode`)
   - 代码格式化

3. **JavaScript Debugger** (内置)
   - 调试 Node.js 应用

4. **GitLens** (`eamodio.gitlens`)
   - Git 增强工具

5. **Path Intellisense** (`christian-kohler.path-intellisense`)
   - 自动完成文件路径

一键安装所有扩展：
```bash
code --install-extension dbaeumer.vscode-eslint
code --install-extension esbenp.prettier-vscode
code --install-extension eamodio.gitlens
code --install-extension christian-kohler.path-intellisense
```

#### VS Code 配置

创建 `.vscode/settings.json`（已包含在项目中）：

```json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.tabSize": 2,
  "editor.insertSpaces": true,
  "files.eol": "\n",
  "files.trimTrailingWhitespace": true,
  "javascript.suggest.autoImports": true,
  "javascript.updateImportsOnFileMove.enabled": "always"
}
```

创建 `.vscode/launch.json`（已包含在项目中）用于调试：

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "type": "node",
      "request": "launch",
      "name": "运行测试",
      "program": "${workspaceFolder}/test/index.js",
      "skipFiles": ["<node_internals>/**"]
    },
    {
      "type": "node",
      "request": "launch",
      "name": "运行示例",
      "program": "${workspaceFolder}/src/example.js",
      "args": ["https://github.com/github/gitignore/archive/refs/heads/main.zip"],
      "skipFiles": ["<node_internals>/**"]
    },
    {
      "type": "node",
      "request": "launch",
      "name": "调试当前文件",
      "program": "${file}",
      "skipFiles": ["<node_internals>/**"]
    }
  ]
}
```

### 2. WebStorm（JetBrains IDE）

专业的 JavaScript IDE，功能强大但需要付费。

- 下载: https://www.jetbrains.com/webstorm/
- 学生可免费使用: https://www.jetbrains.com/student/

### 3. Sublime Text + 插件

轻量级但功能强大的编辑器。

- 下载: https://www.sublimetext.com/
- 推荐插件: Package Control, LSP, LSP-typescript

### 4. Vim/Neovim

终端编辑器，适合高级用户。

推荐配置:
- coc.nvim: 智能补全
- vim-javascript: JavaScript 语法高亮

## 项目结构

```
http-range-zip-reader/
├── src/                      # 源代码
│   ├── httpRangeReader.js   # HTTP Range 请求工具
│   ├── zipReader.js         # ZIP 文件解析器
│   ├── index.js             # 主入口
│   ├── example.js           # 在线示例
│   ├── localTest.js         # 本地测试工具
│   └── test.js              # 旧版测试（将被移除）
├── test/                     # 测试文件
│   ├── index.js             # 测试入口
│   ├── testRunner.js        # 测试框架
│   ├── helpers/
│   │   └── testUtils.js     # 测试工具
│   ├── httpRangeReader.test.js
│   └── zipReader.test.js
├── .vscode/                  # VS Code 配置
│   ├── settings.json        # 编辑器设置
│   └── launch.json          # 调试配置
├── .gitignore               # Git 忽略文件
├── package.json             # 项目配置
├── README.md                # 项目说明
├── USAGE.md                 # 使用指南
├── TESTING.md               # 测试说明
└── DEVELOPMENT.md           # 本文件
```

## 开发工作流

### 1. 创建新功能

```bash
# 创建功能分支
git checkout -b feature/my-new-feature

# 编写代码
code src/myNewFeature.js

# 编写测试
code test/myNewFeature.test.js

# 运行测试
npm test

# 提交代码
git add .
git commit -m "添加新功能: xxx"
```

### 2. 调试

#### 使用 VS Code 调试

1. 在代码中设置断点（点击行号左侧）
2. 按 F5 或点击"运行和调试"
3. 选择配置（运行测试/运行示例）
4. 使用调试工具栏控制执行

#### 使用 console.log 调试

```javascript
console.log('调试信息:', variable);
console.dir(object, { depth: null }); // 深度打印对象
console.trace(); // 打印调用栈
```

#### 使用 Node.js 调试器

```bash
node --inspect-brk test/index.js
```

然后在 Chrome 打开 `chrome://inspect`

### 3. 代码风格

项目使用一致的代码风格：

```javascript
// 使用 ES6+ 语法
import { something } from './module.js';

// 使用 2 空格缩进
function example() {
  const value = 42;
  return value;
}

// 使用箭头函数
const add = (a, b) => a + b;

// 使用 async/await
async function fetchData() {
  const data = await fetch(url);
  return data;
}

// 添加有意义的注释
/**
 * 计算两个数的和
 * @param {number} a - 第一个数
 * @param {number} b - 第二个数
 * @returns {number} 和
 */
function add(a, b) {
  return a + b;
}
```

## 常用命令

```bash
# 运行所有测试
npm test

# 运行特定测试
npm run test:http    # HttpRangeReader 测试
npm run test:zip     # ZipReader 测试

# 运行示例
npm start                                           # 默认示例
npm start https://example.com/file.zip             # 指定 URL
npm run example:local test.zip                      # 本地文件

# 查看代码
code src/                   # VS Code
vim src/zipReader.js       # Vim
```

## Git 工作流

### 提交规范

使用清晰的提交消息：

```bash
# 好的提交消息
git commit -m "添加: ZIP64 支持"
git commit -m "修复: 文件名编码问题"
git commit -m "优化: 减少内存使用"
git commit -m "文档: 更新 README"

# 不好的提交消息
git commit -m "update"
git commit -m "fix bug"
git commit -m "changes"
```

### 分支策略

- `main` - 主分支，保持稳定
- `feature/*` - 新功能分支
- `bugfix/*` - 错误修复分支
- `docs/*` - 文档更新分支

## 性能分析

### 使用 Node.js 内置性能分析

```bash
node --prof src/example.js
node --prof-process isolate-*.log > processed.txt
```

### 内存分析

```javascript
// 在代码中添加
console.log(process.memoryUsage());
```

## 常见问题

### Q: 为什么没有 package-lock.json？

A: 项目零依赖，不需要锁文件。

### Q: 如何添加依赖？

A: 项目目标是保持零依赖。如果确实需要，使用 `npm install <package>`。

### Q: 测试失败怎么办？

A:
1. 检查 Node.js 版本（需要 18+）
2. 查看错误消息和堆栈追踪
3. 使用调试器定位问题
4. 添加 console.log 输出中间状态

### Q: 如何贡献代码？

A:
1. Fork 仓库
2. 创建功能分支
3. 编写代码和测试
4. 提交 Pull Request

## 有用的资源

### Node.js 文档

- [Node.js API 文档](https://nodejs.org/api/)
- [ES6 特性](https://es6-features.org/)
- [MDN JavaScript 参考](https://developer.mozilla.org/en-US/docs/Web/JavaScript)

### ZIP 文件格式

- [ZIP 文件格式规范](https://pkware.cachefly.net/webdocs/casestudies/APPNOTE.TXT)
- [维基百科: ZIP](https://en.wikipedia.org/wiki/ZIP_(file_format))

### HTTP Range 请求

- [HTTP Range Requests - MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/Range_requests)
- [RFC 7233](https://tools.ietf.org/html/rfc7233)

### 学习资源

- [Node.js 最佳实践](https://github.com/goldbergyoni/nodebestpractices)
- [JavaScript 代码整洁之道](https://github.com/ryanmcdermott/clean-code-javascript)

## 生产力工具

### Node.js 版本管理

#### nvm (Node Version Manager)

```bash
# 安装 nvm
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash

# 使用 nvm
nvm install 20
nvm use 20
nvm alias default 20
```

#### fnm (Fast Node Manager) - 更快的替代品

```bash
# 安装 fnm
curl -fsSL https://fnm.vercel.app/install | bash

# 使用 fnm
fnm install 20
fnm use 20
fnm default 20
```

### 代码质量工具

虽然项目目前不使用这些工具，但你可以在本地使用：

#### ESLint

```bash
npm install -D eslint
npx eslint src/
```

#### Prettier

```bash
npm install -D prettier
npx prettier --write src/
```

## 获取帮助

- 提交 Issue: [GitHub Issues](https://github.com/your-repo/issues)
- 查看文档: [README.md](./README.md), [USAGE.md](./USAGE.md), [TESTING.md](./TESTING.md)

## 贡献指南

1. **代码质量**: 确保代码清晰、有注释
2. **测试覆盖**: 为新功能添加测试
3. **文档更新**: 更新相关文档
4. **向后兼容**: 避免破坏性更改
5. **性能**: 注意性能影响

## 下一步

- 阅读 [README.md](./README.md) 了解项目概述
- 阅读 [USAGE.md](./USAGE.md) 学习如何使用
- 阅读 [TESTING.md](./TESTING.md) 了解测试框架
- 查看 [src/](./src/) 了解代码结构
- 运行 `npm test` 验证环境

祝你编码愉快！🚀
