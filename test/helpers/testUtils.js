/**
 * 测试辅助工具
 * 用于创建测试 ZIP 文件和模拟 HTTP 服务器
 */

import fs from 'fs/promises';
import { createWriteStream } from 'fs';
import { promisify } from 'util';
import zlib from 'zlib';
import http from 'http';
import { pipeline } from 'stream/promises';

const deflateRaw = promisify(zlib.deflateRaw);

/**
 * 创建一个简单的 ZIP 文件
 */
export async function createTestZip(outputPath, files) {
  const localFiles = [];
  const centralDirectory = [];
  let offset = 0;

  // 写入本地文件头和数据
  const chunks = [];

  for (const file of files) {
    const fileName = Buffer.from(file.name, 'utf8');
    const content = Buffer.from(file.content, 'utf8');

    // 压缩内容（如果需要）
    let compressedContent;
    let compressionMethod;

    if (file.compress !== false) {
      compressedContent = await deflateRaw(content);
      compressionMethod = 8; // DEFLATE
    } else {
      compressedContent = content;
      compressionMethod = 0; // Store
    }

    // 计算 CRC32
    const crc32 = calculateCRC32(content);

    // 本地文件头
    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0); // 签名
    localHeader.writeUInt16LE(20, 4); // 版本
    localHeader.writeUInt16LE(0, 6); // 标志
    localHeader.writeUInt16LE(compressionMethod, 8); // 压缩方法
    localHeader.writeUInt16LE(0, 10); // 修改时间
    localHeader.writeUInt16LE(0, 12); // 修改日期
    localHeader.writeUInt32LE(crc32, 14); // CRC32
    localHeader.writeUInt32LE(compressedContent.length, 18); // 压缩大小
    localHeader.writeUInt32LE(content.length, 22); // 原始大小
    localHeader.writeUInt16LE(fileName.length, 26); // 文件名长度
    localHeader.writeUInt16LE(0, 28); // 额外字段长度

    chunks.push(localHeader);
    chunks.push(fileName);
    chunks.push(compressedContent);

    // 保存信息用于中央目录
    localFiles.push({
      name: fileName,
      crc32,
      compressedSize: compressedContent.length,
      uncompressedSize: content.length,
      compressionMethod,
      offset
    });

    offset += localHeader.length + fileName.length + compressedContent.length;
  }

  // 写入中央目录
  const centralDirStart = offset;

  for (const file of localFiles) {
    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0); // 签名
    centralHeader.writeUInt16LE(20, 4); // 制作版本
    centralHeader.writeUInt16LE(20, 6); // 需要版本
    centralHeader.writeUInt16LE(0, 8); // 标志
    centralHeader.writeUInt16LE(file.compressionMethod, 10); // 压缩方法
    centralHeader.writeUInt16LE(0, 12); // 修改时间
    centralHeader.writeUInt16LE(0, 14); // 修改日期
    centralHeader.writeUInt32LE(file.crc32, 16); // CRC32
    centralHeader.writeUInt32LE(file.compressedSize, 20); // 压缩大小
    centralHeader.writeUInt32LE(file.uncompressedSize, 24); // 原始大小
    centralHeader.writeUInt16LE(file.name.length, 28); // 文件名长度
    centralHeader.writeUInt16LE(0, 30); // 额外字段长度
    centralHeader.writeUInt16LE(0, 32); // 注释长度
    centralHeader.writeUInt16LE(0, 34); // 磁盘号
    centralHeader.writeUInt16LE(0, 36); // 内部属性
    centralHeader.writeUInt32LE(0, 38); // 外部属性
    centralHeader.writeUInt32LE(file.offset, 42); // 本地头偏移

    chunks.push(centralHeader);
    chunks.push(file.name);

    offset += centralHeader.length + file.name.length;
  }

  const centralDirSize = offset - centralDirStart;

  // 写入 EOCD
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0); // 签名
  eocd.writeUInt16LE(0, 4); // 磁盘号
  eocd.writeUInt16LE(0, 6); // 中央目录磁盘号
  eocd.writeUInt16LE(files.length, 8); // 本磁盘记录数
  eocd.writeUInt16LE(files.length, 10); // 总记录数
  eocd.writeUInt32LE(centralDirSize, 12); // 中央目录大小
  eocd.writeUInt32LE(centralDirStart, 16); // 中央目录偏移
  eocd.writeUInt16LE(0, 20); // 注释长度

  chunks.push(eocd);

  // 写入文件
  const zipData = Buffer.concat(chunks);
  await fs.writeFile(outputPath, zipData);

  return {
    path: outputPath,
    size: zipData.length,
    fileCount: files.length
  };
}

/**
 * 简单的 CRC32 计算
 */
function calculateCRC32(buffer) {
  const table = makeCRC32Table();
  let crc = 0xffffffff;

  for (let i = 0; i < buffer.length; i++) {
    const byte = buffer[i];
    crc = (crc >>> 8) ^ table[(crc ^ byte) & 0xff];
  }

  return (crc ^ 0xffffffff) >>> 0;
}

function makeCRC32Table() {
  const table = new Uint32Array(256);

  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c;
  }

  return table;
}

/**
 * 创建模拟 HTTP 服务器
 */
export class MockHttpServer {
  constructor() {
    this.server = null;
    this.port = null;
    this.files = new Map();
  }

  /**
   * 添加文件到服务器
   */
  addFile(path, content) {
    this.files.set(path, Buffer.from(content));
  }

  /**
   * 从文件系统添加文件
   */
  async addFileFromDisk(path, filePath) {
    const content = await fs.readFile(filePath);
    this.files.set(path, content);
  }

  /**
   * 启动服务器
   */
  async start(port = 0) {
    return new Promise((resolve, reject) => {
      this.server = http.createServer((req, res) => {
        const url = new URL(req.url, `http://localhost:${this.port}`);
        const path = url.pathname;

        const content = this.files.get(path);
        if (!content) {
          res.writeHead(404, { 'Content-Type': 'text/plain' });
          res.end('Not Found');
          return;
        }

        // 处理 Range 请求
        const rangeHeader = req.headers.range;

        if (rangeHeader) {
          const [, range] = rangeHeader.split('=');
          const [start, end] = range.split('-').map(Number);

          const actualStart = start;
          const actualEnd = end || content.length - 1;
          const chunk = content.slice(actualStart, actualEnd + 1);

          res.writeHead(206, {
            'Content-Type': 'application/octet-stream',
            'Content-Length': chunk.length,
            'Content-Range': `bytes ${actualStart}-${actualEnd}/${content.length}`,
            'Accept-Ranges': 'bytes'
          });
          res.end(chunk);
        } else {
          // 普通请求
          res.writeHead(200, {
            'Content-Type': 'application/octet-stream',
            'Content-Length': content.length,
            'Accept-Ranges': 'bytes'
          });
          res.end(content);
        }
      });

      this.server.listen(port, () => {
        this.port = this.server.address().port;
        resolve(this.port);
      });

      this.server.on('error', reject);
    });
  }

  /**
   * 停止服务器
   */
  async stop() {
    if (this.server) {
      return new Promise((resolve) => {
        this.server.close(resolve);
      });
    }
  }

  /**
   * 获取 URL
   */
  getUrl(path) {
    return `http://localhost:${this.port}${path}`;
  }
}

/**
 * 断言辅助函数
 */
export function assertEquals(actual, expected, message) {
  if (actual !== expected) {
    throw new Error(
      message || `Expected ${expected} but got ${actual}`
    );
  }
}

export function assertDeepEquals(actual, expected, message) {
  const actualStr = JSON.stringify(actual);
  const expectedStr = JSON.stringify(expected);

  if (actualStr !== expectedStr) {
    throw new Error(
      message || `Expected ${expectedStr} but got ${actualStr}`
    );
  }
}

export function assertTrue(value, message) {
  if (!value) {
    throw new Error(message || `Expected true but got ${value}`);
  }
}

export function assertThrows(fn, expectedError, message) {
  let threw = false;
  let error = null;

  try {
    fn();
  } catch (e) {
    threw = true;
    error = e;
  }

  if (!threw) {
    throw new Error(message || 'Expected function to throw');
  }

  if (expectedError && !error.message.includes(expectedError)) {
    throw new Error(
      `Expected error message to include "${expectedError}" but got "${error.message}"`
    );
  }
}

export async function assertThrowsAsync(fn, expectedError, message) {
  let threw = false;
  let error = null;

  try {
    await fn();
  } catch (e) {
    threw = true;
    error = e;
  }

  if (!threw) {
    throw new Error(message || 'Expected function to throw');
  }

  if (expectedError && !error.message.includes(expectedError)) {
    throw new Error(
      `Expected error message to include "${expectedError}" but got "${error.message}"`
    );
  }
}
