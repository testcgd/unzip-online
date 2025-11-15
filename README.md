# HTTP Range ZIP Reader

使用 HTTP Range 请求读取远程 ZIP 文件头并实现部分下载，无需下载整个 ZIP 文件即可查看文件列表和提取单个文件。

## 功能特性

- ✅ 使用 HTTP Range 请求读取 ZIP 文件的中央目录
- ✅ 列出 ZIP 文件中的所有文件，无需下载整个文件
- ✅ 部分下载和解压 ZIP 文件中的单个文件
- ✅ 支持 DEFLATE 压缩格式
- ✅ 支持无压缩的存储格式
- ✅ 纯 Node.js 实现，无需外部依赖

## 工作原理

ZIP 文件的结构：
```
[文件1数据][文件2数据]...[中央目录][EOCD]
```

- **EOCD** (End of Central Directory): 位于文件末尾，包含中央目录的位置信息
- **中央目录**: 包含所有文件的元数据（文件名、大小、偏移量等）
- **文件数据**: 实际的压缩文件内容

本工具通过以下步骤实现高效读取：

1. 使用 HTTP Range 请求读取文件末尾的几 KB 数据
2. 查找并解析 EOCD 记录，获取中央目录位置
3. 使用 HTTP Range 请求读取中央目录
4. 解析中央目录，获取所有文件的元数据
5. 需要时，使用 HTTP Range 请求下载单个文件

这样只需要几个小的 HTTP 请求就能获取整个 ZIP 文件的目录结构，而不需要下载整个文件。

## 安装

```bash
git clone <repository-url>
cd http-range-zip-reader
npm install
```

## 使用方法

### 基本示例

```javascript
import { ZipReader } from './src/zipReader.js';

const zipUrl = 'https://example.com/file.zip';
const zipReader = new ZipReader(zipUrl);

// 获取文件列表
const files = await zipReader.getFileList();
console.log('文件列表:', files);

// 提取单个文件
const content = await zipReader.extractFile('path/to/file.txt');
console.log('文件内容:', content.toString());
```

### 运行示例

```bash
# 使用默认 URL
npm start

# 或指定自己的 ZIP 文件 URL
npm start https://example.com/your-file.zip
```

### 运行测试

```bash
npm test
```

## API 文档

### HttpRangeReader

HTTP Range 请求工具类。

#### 构造函数

```javascript
const reader = new HttpRangeReader(url);
```

#### 方法

- `async getContentLength()` - 获取文件大小
- `async readRange(start, end)` - 读取指定字节范围 [start, end]
- `async readTail(size)` - 读取文件末尾指定大小的字节
- `async downloadAll()` - 下载整个文件

### ZipReader

ZIP 文件读取器。

#### 构造函数

```javascript
const zipReader = new ZipReader(url);
```

#### 方法

- `async getFileList()` - 获取 ZIP 文件中的所有文件列表
- `async extractFile(fileName)` - 提取并解压指定文件
- `async downloadFileRange(fileName, start, end)` - 部分下载文件（返回压缩数据）

#### 文件信息对象

```javascript
{
  fileName: string,           // 文件名
  compressionMethod: number,  // 压缩方法 (0=无压缩, 8=DEFLATE)
  crc32: number,             // CRC32 校验和
  compressedSize: number,    // 压缩后大小
  uncompressedSize: number,  // 原始大小
  localHeaderOffset: number, // 本地文件头偏移
  isDirectory: boolean       // 是否为目录
}
```

## 示例输出

```
📦 HTTP Range ZIP Reader 示例

正在读取: https://github.com/github/gitignore/archive/refs/heads/main.zip

📊 获取文件信息...
   文件大小: 0.31 MB

📋 读取 ZIP 文件目录...
   找到 486 个文件/目录

📄 文件列表（前10个）:
   1. 📁 gitignore-main/
   2. 📄 gitignore-main/.gitattributes (0.02 KB)
   3. 📄 gitignore-main/.gitignore (0.01 KB)
   4. 📄 gitignore-main/README.md (0.84 KB)
   5. 📁 gitignore-main/community/
   ...

⬇️  下载并解压文件: gitignore-main/.gitattributes
   压缩大小: 0.04 KB
   原始大小: 0.02 KB
   压缩方法: DEFLATE

✅ 文件已保存到: ./downloaded_.gitattributes
   文件大小: 0.02 KB

📊 统计信息:
   总文件数: 463
   总目录数: 23
   原始总大小: 0.83 MB
   压缩后大小: 0.31 MB
   压缩率: 62.50%

✨ 完成！
💡 提示: 整个过程中只下载了文件头和一个文件，而不是整个 ZIP 文件
```

## 应用场景

1. **大文件浏览**: 浏览大型 ZIP 文件的内容而不下载整个文件
2. **选择性下载**: 只下载 ZIP 中需要的特定文件
3. **云存储优化**: 减少云存储的数据传输成本
4. **在线文件查看器**: 构建 Web 应用程序来浏览远程 ZIP 文件
5. **CI/CD 优化**: 只提取构建产物中需要的文件

## 限制

- 仅支持标准 ZIP 格式（不支持 ZIP64）
- 仅支持 DEFLATE 和无压缩两种压缩方法
- 不支持加密的 ZIP 文件
- 需要服务器支持 HTTP Range 请求
- 不支持分卷 ZIP 文件

## 技术细节

### ZIP 文件格式

ZIP 文件由以下部分组成：

1. **本地文件头 + 文件数据**（每个文件重复）
2. **中央目录记录**（每个文件重复）
3. **中央目录结束记录** (EOCD)

### HTTP Range 请求

HTTP Range 请求允许客户端请求文件的特定字节范围：

```
GET /file.zip HTTP/1.1
Range: bytes=0-1023

HTTP/1.1 206 Partial Content
Content-Range: bytes 0-1023/10240
Content-Length: 1024
```

## 许可证

MIT

## 贡献

欢迎提交 Issue 和 Pull Request！
