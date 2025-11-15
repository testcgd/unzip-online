/**
 * 本地测试 - 使用本地文件系统模拟 HTTP Range 请求
 * 用于在没有网络连接的环境中测试 ZIP 解析逻辑
 */

import fs from 'fs/promises';
import { promisify } from 'util';
import zlib from 'zlib';

const inflateRaw = promisify(zlib.inflateRaw);

// ZIP 文件格式常量
const EOCD_SIGNATURE = 0x06054b50;
const CENTRAL_DIR_SIGNATURE = 0x02014b50;
const LOCAL_FILE_SIGNATURE = 0x504b0304;

class LocalZipReader {
  constructor(filePath) {
    this.filePath = filePath;
    this.fileHandle = null;
    this.fileSize = 0;
  }

  async open() {
    this.fileHandle = await fs.open(this.filePath, 'r');
    const stats = await this.fileHandle.stat();
    this.fileSize = stats.size;
  }

  async close() {
    if (this.fileHandle) {
      await this.fileHandle.close();
    }
  }

  async readRange(start, end) {
    const length = end - start + 1;
    const buffer = Buffer.allocUnsafe(length);
    await this.fileHandle.read(buffer, 0, length, start);
    return buffer;
  }

  async readTail(size) {
    const start = Math.max(0, this.fileSize - size);
    return this.readRange(start, this.fileSize - 1);
  }

  findEOCD(buffer) {
    for (let i = buffer.length - 22; i >= 0; i--) {
      if (buffer.readUInt32LE(i) === EOCD_SIGNATURE) {
        return i;
      }
    }
    return -1;
  }

  parseEOCD(buffer, offset) {
    return {
      signature: buffer.readUInt32LE(offset),
      diskNumber: buffer.readUInt16LE(offset + 4),
      centralDirDisk: buffer.readUInt16LE(offset + 6),
      diskEntries: buffer.readUInt16LE(offset + 8),
      totalEntries: buffer.readUInt16LE(offset + 10),
      centralDirSize: buffer.readUInt32LE(offset + 12),
      centralDirOffset: buffer.readUInt32LE(offset + 16),
      commentLength: buffer.readUInt16LE(offset + 20),
    };
  }

  parseCentralDirectory(buffer, entryCount) {
    const files = [];
    let offset = 0;

    for (let i = 0; i < entryCount; i++) {
      if (buffer.readUInt32LE(offset) !== CENTRAL_DIR_SIGNATURE) {
        throw new Error(`无效的中央目录签名，位置: ${offset}`);
      }

      const fileNameLength = buffer.readUInt16LE(offset + 28);
      const extraFieldLength = buffer.readUInt16LE(offset + 30);
      const commentLength = buffer.readUInt16LE(offset + 32);

      const fileName = buffer.toString('utf8', offset + 46, offset + 46 + fileNameLength);

      const fileInfo = {
        fileName: fileName,
        compressionMethod: buffer.readUInt16LE(offset + 10),
        crc32: buffer.readUInt32LE(offset + 16),
        compressedSize: buffer.readUInt32LE(offset + 20),
        uncompressedSize: buffer.readUInt32LE(offset + 24),
        localHeaderOffset: buffer.readUInt32LE(offset + 42),
        isDirectory: fileName.endsWith('/'),
      };

      files.push(fileInfo);
      offset += 46 + fileNameLength + extraFieldLength + commentLength;
    }

    return files;
  }

  async readCentralDirectory() {
    const tailSize = Math.min(65536, this.fileSize);
    const tailData = await this.readTail(tailSize);

    const eocdOffset = this.findEOCD(tailData);
    if (eocdOffset === -1) {
      throw new Error('无法找到 ZIP 文件的 EOCD 记录');
    }

    const eocd = this.parseEOCD(tailData, eocdOffset);

    const centralDirData = await this.readRange(
      eocd.centralDirOffset,
      eocd.centralDirOffset + eocd.centralDirSize - 1
    );

    return this.parseCentralDirectory(centralDirData, eocd.totalEntries);
  }

  async readLocalFileHeader(offset) {
    const headerData = await this.readRange(offset, offset + 30);

    if (headerData.readUInt32LE(0) !== LOCAL_FILE_SIGNATURE) {
      throw new Error('无效的本地文件头签名');
    }

    const fileNameLength = headerData.readUInt16LE(26);
    const extraFieldLength = headerData.readUInt16LE(28);

    return {
      fileNameLength,
      extraFieldLength,
      dataOffset: offset + 30 + fileNameLength + extraFieldLength,
    };
  }

  async extractFile(fileInfo) {
    const localHeader = await this.readLocalFileHeader(fileInfo.localHeaderOffset);

    const compressedData = await this.readRange(
      localHeader.dataOffset,
      localHeader.dataOffset + fileInfo.compressedSize - 1
    );

    if (fileInfo.compressionMethod === 0) {
      return compressedData;
    } else if (fileInfo.compressionMethod === 8) {
      return await inflateRaw(compressedData);
    } else {
      throw new Error(`不支持的压缩方法: ${fileInfo.compressionMethod}`);
    }
  }
}

async function testLocalZip(zipPath) {
  console.log('📦 本地 ZIP 文件测试\n');
  console.log(`文件路径: ${zipPath}\n`);

  const reader = new LocalZipReader(zipPath);

  try {
    await reader.open();

    console.log(`📊 文件大小: ${(reader.fileSize / 1024).toFixed(2)} KB\n`);

    console.log('📋 读取 ZIP 文件目录...');
    const files = await reader.readCentralDirectory();
    console.log(`   找到 ${files.length} 个文件/目录\n`);

    console.log('📄 文件列表:');
    files.forEach((file, index) => {
      const size = file.isDirectory ? '' : `(${(file.uncompressedSize / 1024).toFixed(2)} KB)`;
      const type = file.isDirectory ? '📁' : '📄';
      console.log(`   ${index + 1}. ${type} ${file.fileName} ${size}`);
    });

    const firstFile = files.find(f => !f.isDirectory);
    if (firstFile) {
      console.log(`\n⬇️  提取文件: ${firstFile.fileName}`);
      const content = await reader.extractFile(firstFile);
      console.log(`   解压后大小: ${content.length} 字节`);

      if (content.length < 500) {
        console.log(`\n   内容:\n${content.toString('utf8')}`);
      } else {
        console.log(`\n   前200字符:\n${content.slice(0, 200).toString('utf8')}`);
      }
    }

    console.log('\n✅ 测试完成！');

  } catch (error) {
    console.error('❌ 错误:', error.message);
    throw error;
  } finally {
    await reader.close();
  }
}

// 如果直接运行此文件
if (process.argv[2]) {
  testLocalZip(process.argv[2]).catch(console.error);
} else {
  console.log('用法: node localTest.js <zip文件路径>');
  console.log('示例: node localTest.js test.zip');
}

export { LocalZipReader, testLocalZip };
