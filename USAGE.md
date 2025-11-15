# 使用指南

## 快速开始

### 1. 在线 ZIP 文件（HTTP Range 请求）

```javascript
import { ZipReader } from './src/index.js';

const zipUrl = 'https://example.com/file.zip';
const zipReader = new ZipReader(zipUrl);

// 列出所有文件
const files = await zipReader.getFileList();
files.forEach(file => {
  console.log(`${file.fileName} - ${file.uncompressedSize} bytes`);
});

// 提取单个文件
const content = await zipReader.extractFile('path/to/file.txt');
console.log(content.toString());
```

### 2. 本地 ZIP 文件测试

```bash
# 创建测试 ZIP 文件
echo "Hello World" > test.txt
echo "This is a test" > test2.txt
zip test.zip test.txt test2.txt

# 运行本地测试
node src/localTest.js test.zip
```

## API 示例

### 获取文件信息

```javascript
import { ZipReader } from './src/index.js';

const zipReader = new ZipReader('https://example.com/file.zip');

// 获取 ZIP 文件大小
const size = await zipReader.httpReader.getContentLength();
console.log(`ZIP 文件大小: ${size} bytes`);

// 获取文件列表
const files = await zipReader.getFileList();
console.log(`总共 ${files.length} 个文件`);

// 过滤特定文件
const txtFiles = files.filter(f => f.fileName.endsWith('.txt'));
console.log(`找到 ${txtFiles.length} 个 .txt 文件`);
```

### 批量提取文件

```javascript
import { ZipReader } from './src/index.js';
import fs from 'fs/promises';
import path from 'path';

const zipReader = new ZipReader('https://example.com/archive.zip');
const files = await zipReader.getFileList();

// 提取所有 .js 文件
const jsFiles = files.filter(f => f.fileName.endsWith('.js') && !f.isDirectory);

for (const file of jsFiles) {
  const content = await zipReader.extractFile(file.fileName);
  const outputPath = path.join('./output', file.fileName);

  // 创建目录
  await fs.mkdir(path.dirname(outputPath), { recursive: true });

  // 保存文件
  await fs.writeFile(outputPath, content);
  console.log(`已提取: ${file.fileName}`);
}
```

### 部分下载（获取压缩数据）

```javascript
import { ZipReader } from './src/index.js';

const zipReader = new ZipReader('https://example.com/file.zip');

// 下载压缩数据的前 1KB
const compressedData = await zipReader.downloadFileRange('large-file.bin', 0, 1023);
console.log(`下载了 ${compressedData.length} 字节的压缩数据`);
```

### 直接使用 HttpRangeReader

```javascript
import { HttpRangeReader } from './src/index.js';

const reader = new HttpRangeReader('https://example.com/file.bin');

// 读取文件头（前 1KB）
const header = await reader.readRange(0, 1023);
console.log('文件头:', header);

// 读取文件尾（最后 1KB）
const tail = await reader.readTail(1024);
console.log('文件尾:', tail);

// 下载整个文件
const fullContent = await reader.downloadAll();
console.log(`文件大小: ${fullContent.length} bytes`);
```

## 高级用法

### 自定义错误处理

```javascript
import { ZipReader } from './src/index.js';

async function safeExtractFile(zipUrl, fileName) {
  const zipReader = new ZipReader(zipUrl);

  try {
    const files = await zipReader.getFileList();

    if (!files.find(f => f.fileName === fileName)) {
      throw new Error(`文件不存在: ${fileName}`);
    }

    return await zipReader.extractFile(fileName);
  } catch (error) {
    if (error.message.includes('HTTP')) {
      console.error('网络错误:', error.message);
    } else if (error.message.includes('压缩')) {
      console.error('解压错误:', error.message);
    } else {
      console.error('未知错误:', error.message);
    }
    throw error;
  }
}
```

### 统计 ZIP 文件信息

```javascript
import { ZipReader } from './src/index.js';

async function analyzeZip(zipUrl) {
  const zipReader = new ZipReader(zipUrl);
  const files = await zipReader.getFileList();

  const stats = {
    totalFiles: 0,
    totalDirs: 0,
    totalSize: 0,
    totalCompressedSize: 0,
    fileTypes: {},
  };

  files.forEach(file => {
    if (file.isDirectory) {
      stats.totalDirs++;
    } else {
      stats.totalFiles++;
      stats.totalSize += file.uncompressedSize;
      stats.totalCompressedSize += file.compressedSize;

      const ext = file.fileName.split('.').pop() || 'no-ext';
      stats.fileTypes[ext] = (stats.fileTypes[ext] || 0) + 1;
    }
  });

  stats.compressionRatio = (1 - stats.totalCompressedSize / stats.totalSize) * 100;

  return stats;
}

const stats = await analyzeZip('https://example.com/archive.zip');
console.log('ZIP 文件统计:', stats);
```

### 搜索文件

```javascript
import { ZipReader } from './src/index.js';

async function searchFiles(zipUrl, pattern) {
  const zipReader = new ZipReader(zipUrl);
  const files = await zipReader.getFileList();

  const regex = new RegExp(pattern, 'i');
  return files.filter(f => regex.test(f.fileName));
}

// 查找所有图片文件
const images = await searchFiles(
  'https://example.com/archive.zip',
  '\\.(jpg|png|gif|svg)$'
);

console.log('找到的图片:', images.map(f => f.fileName));
```

## 性能优化技巧

### 1. 缓存文件列表

```javascript
const zipReader = new ZipReader('https://example.com/file.zip');

// 只读取一次文件列表
const files = await zipReader.getFileList();

// 后续操作使用缓存的列表
const file1 = await zipReader.extractFile(files[0].fileName);
const file2 = await zipReader.extractFile(files[1].fileName);
```

### 2. 并行提取多个文件

```javascript
const zipReader = new ZipReader('https://example.com/file.zip');

const fileNames = ['file1.txt', 'file2.txt', 'file3.txt'];

// 并行提取
const contents = await Promise.all(
  fileNames.map(name => zipReader.extractFile(name))
);
```

### 3. 只提取小文件

```javascript
const zipReader = new ZipReader('https://example.com/file.zip');
const files = await zipReader.getFileList();

// 只提取小于 1MB 的文件
const smallFiles = files.filter(f =>
  !f.isDirectory && f.uncompressedSize < 1024 * 1024
);

for (const file of smallFiles) {
  const content = await zipReader.extractFile(file.fileName);
  // 处理文件...
}
```

## 错误处理

### 常见错误

1. **服务器不支持 HTTP Range**
```
HTTP 200: OK (应该是 206 Partial Content)
```
解决方案：确保服务器支持 Range 请求

2. **ZIP 文件损坏**
```
无法找到 ZIP 文件的 EOCD 记录
```
解决方案：检查 ZIP 文件是否完整

3. **不支持的压缩方法**
```
不支持的压缩方法: 12
```
解决方案：当前只支持方法 0 (无压缩) 和 8 (DEFLATE)

4. **网络错误**
```
getaddrinfo ENOTFOUND example.com
```
解决方案：检查网络连接和 URL 是否正确

## 调试

启用详细日志：

```javascript
import { ZipReader } from './src/index.js';

// 添加调试包装
class DebugZipReader extends ZipReader {
  async readRange(start, end) {
    console.log(`[DEBUG] Reading bytes ${start}-${end}`);
    return await super.readRange(start, end);
  }
}

const zipReader = new DebugZipReader('https://example.com/file.zip');
```

## 测试

### 单元测试

```bash
npm test
```

### 集成测试

```bash
# 使用默认测试文件
npm start

# 使用自定义 URL
npm start https://your-url.com/test.zip
```

### 本地测试

```bash
node src/localTest.js your-local-file.zip
```
