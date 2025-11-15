# 测试说明

本项目包含完整的单元测试套件，用于验证 HTTP Range ZIP Reader 的功能。

## 测试框架

项目使用自定义的轻量级测试框架，基于 Node.js 内置的 `assert` 模块，**无需安装任何外部依赖**。

### 测试框架特性

- ✅ 零依赖 - 使用 Node.js 内置模块
- ✅ 简单易用 - 类似 Jest/Mocha 的 API
- ✅ 测试套件支持 - describe/it 语法
- ✅ 钩子函数 - beforeAll/afterAll/beforeEach/afterEach
- ✅ 详细的测试报告
- ✅ 错误堆栈追踪

## 快速开始

### 运行所有测试

```bash
npm test
```

### 运行特定测试文件

```bash
node test/httpRangeReader.test.js
node test/zipReader.test.js
```

## 测试结构

```
test/
├── index.js                    # 测试入口
├── testRunner.js               # 测试运行器
├── helpers/
│   └── testUtils.js           # 测试工具（创建 ZIP、模拟服务器等）
├── httpRangeReader.test.js    # HttpRangeReader 单元测试
└── zipReader.test.js          # ZipReader 单元测试
```

## 测试覆盖范围

### HttpRangeReader 测试

- ✅ 获取文件大小
- ✅ 缓存文件大小
- ✅ 读取指定范围的字节
- ✅ 读取中间部分的字节
- ✅ 读取文件末尾
- ✅ 读取大于文件大小的尾部
- ✅ 下载整个文件
- ✅ 单字节读取
- ✅ 网络错误处理

**覆盖的文件**: `src/httpRangeReader.js`

### ZipReader 测试

- ✅ 读取文件列表
- ✅ 识别文件属性
- ✅ 识别压缩方法
- ✅ 提取压缩文件 (DEFLATE)
- ✅ 提取未压缩文件 (Store)
- ✅ 提取大文件
- ✅ 提取所有文件
- ✅ 文件不存在时的错误处理
- ✅ 部分下载文件
- ✅ 缓存文件列表
- ✅ 正确解析文件大小

**覆盖的文件**: `src/zipReader.js`

## 测试工具

### MockHttpServer

模拟 HTTP 服务器，支持 Range 请求：

```javascript
import { MockHttpServer } from './helpers/testUtils.js';

const server = new MockHttpServer();
server.addFile('/test.bin', Buffer.from('test content'));
await server.start();

const url = server.getUrl('/test.bin');
// 使用 url 进行测试...

await server.stop();
```

### createTestZip

创建测试用的 ZIP 文件：

```javascript
import { createTestZip } from './helpers/testUtils.js';

const zipInfo = await createTestZip('test.zip', [
  { name: 'file1.txt', content: 'Hello', compress: true },
  { name: 'file2.txt', content: 'World', compress: false }
]);

console.log(`创建了 ${zipInfo.fileCount} 个文件`);
```

### 断言函数

```javascript
import {
  assertEquals,
  assertTrue,
  assertThrows,
  assertThrowsAsync
} from './helpers/testUtils.js';

// 相等断言
assertEquals(actual, expected, 'optional message');

// 真值断言
assertTrue(value, 'optional message');

// 异常断言（同步）
assertThrows(() => {
  throw new Error('test');
}, 'test');

// 异常断言（异步）
await assertThrowsAsync(async () => {
  throw new Error('test');
}, 'test');
```

## 编写测试

### 基本测试

```javascript
import { describe, it } from './testRunner.js';
import assert from 'assert';

describe('我的功能', () => {
  it('应该能正常工作', async () => {
    const result = await myFunction();
    assert.strictEqual(result, 'expected');
  });

  it('应该在错误时抛出异常', async () => {
    await assert.rejects(
      async () => await myFunction('invalid'),
      /错误消息/
    );
  });
});
```

### 使用钩子

```javascript
import { describe, it, beforeAll, afterAll, beforeEach, afterEach } from './testRunner.js';

describe('带钩子的测试', () => {
  let server;

  beforeAll(async () => {
    // 在所有测试前运行一次
    server = await startServer();
  });

  afterAll(async () => {
    // 在所有测试后运行一次
    await server.stop();
  });

  beforeEach(() => {
    // 在每个测试前运行
    console.log('测试开始');
  });

  afterEach(() => {
    // 在每个测试后运行
    console.log('测试结束');
  });

  it('测试 1', () => {
    // 测试代码
  });

  it('测试 2', () => {
    // 测试代码
  });
});
```

### 跳过测试

```javascript
import { describe, it, skip } from './testRunner.js';

describe('功能测试', () => {
  it('正常测试', () => {
    // 会运行
  });

  skip('暂时跳过的测试', () => {
    // 不会运行
  });
});
```

## 测试输出示例

```
HTTP Range ZIP Reader - Test Suite
===================================

🧪 Running Tests

HttpRangeReader:
  ✓ 应该能获取文件大小
  ✓ 应该能缓存文件大小
  ✓ 应该能读取指定范围的字节
  ✓ 应该能读取中间部分的字节
  ✓ 应该能读取文件末尾
  ✓ 应该能读取大于文件大小的尾部
  ✓ 应该能下载整个文件
  ✓ 应该能处理单字节读取
  ✓ 应该在网络错误时抛出异常

ZipReader:
  ✓ 应该能读取文件列表
  ✓ 应该能识别文件属性
  ✓ 应该能识别压缩方法
  ✓ 应该能提取压缩文件
  ✓ 应该能提取未压缩文件
  ✓ 应该能提取大文件
  ✓ 应该能提取所有文件
  ✓ 应该在文件不存在时抛出异常
  ✓ 应该能部分下载文件
  ✓ 应该能缓存文件列表
  ✓ 应该能正确解析文件大小

──────────────────────────────────────────────────
Test Summary:
  Total:   20
  ✓ Passed:  20
──────────────────────────────────────────────────
✅ All tests passed!
```

## 持续集成

### GitHub Actions

创建 `.github/workflows/test.yml`:

```yaml
name: Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest

    strategy:
      matrix:
        node-version: [18.x, 20.x]

    steps:
    - uses: actions/checkout@v3
    - name: Use Node.js ${{ matrix.node-version }}
      uses: actions/setup-node@v3
      with:
        node-version: ${{ matrix.node-version }}
    - run: npm test
```

## 调试测试

### 启用详细日志

在测试中添加 console.log：

```javascript
it('测试名称', async () => {
  console.log('调试信息');
  const result = await myFunction();
  console.log('结果:', result);
  assert.strictEqual(result, 'expected');
});
```

### 使用 Node.js 调试器

```bash
node --inspect-brk test/index.js
```

然后在 Chrome 中打开 `chrome://inspect`

### VS Code 调试配置

在 `.vscode/launch.json` 中添加：

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "type": "node",
      "request": "launch",
      "name": "Run Tests",
      "program": "${workspaceFolder}/test/index.js",
      "skipFiles": ["<node_internals>/**"]
    }
  ]
}
```

## 常见问题

### Q: 为什么不使用 Jest 或 Mocha？

A: 为了保持项目零依赖，我们实现了一个轻量级的测试框架。它提供了足够的功能来测试我们的代码，同时保持简单和快速。

### Q: 如何添加新的测试文件？

A: 在 `test/` 目录下创建以 `.test.js` 结尾的文件，测试运行器会自动发现并运行它。

### Q: 测试失败时如何获取更多信息？

A: 测试框架会自动打印错误消息和堆栈追踪的前几行。你也可以在测试中添加 console.log 来输出调试信息。

### Q: 如何测试网络相关的功能？

A: 使用 `MockHttpServer` 来创建本地 HTTP 服务器进行测试，避免依赖外部网络。

### Q: 测试文件在哪里清理？

A: 使用 `afterAll` 钩子来清理测试文件：

```javascript
afterAll(async () => {
  await fs.unlink(testFilePath);
});
```

## 性能测试

如果需要性能测试，可以这样做：

```javascript
it('性能测试', async () => {
  const start = Date.now();

  // 执行操作
  await myFunction();

  const duration = Date.now() - start;
  console.log(`执行时间: ${duration}ms`);

  assertTrue(duration < 1000, '应该在 1 秒内完成');
});
```

## 贡献测试

如果你要添加新功能，请同时添加相应的测试：

1. 在 `test/` 目录创建或更新测试文件
2. 运行 `npm test` 确保所有测试通过
3. 提交代码时包含测试

## 测试覆盖率

虽然我们没有集成覆盖率工具，但你可以手动使用 Node.js 内置的覆盖率功能（Node.js 18+）：

```bash
node --experimental-test --experimental-coverage test/index.js
```

## 最佳实践

1. **一个测试只测试一件事** - 保持测试简单和专注
2. **使用描述性的测试名称** - 让测试失败时容易理解原因
3. **避免测试之间的依赖** - 每个测试应该独立运行
4. **清理资源** - 使用 afterEach/afterAll 清理测试创建的资源
5. **模拟外部依赖** - 使用 MockHttpServer 而不是真实的网络请求
6. **测试错误情况** - 不仅测试正常流程，也要测试错误处理

## 相关资源

- [Node.js Assert 文档](https://nodejs.org/api/assert.html)
- [项目 README](./README.md)
- [使用指南](./USAGE.md)
