/**
 * ZIP 文件读取器
 * 使用 HTTP Range 请求读取 ZIP 文件头和部分下载文件
 */

import { HttpRangeReader } from './httpRangeReader.js';
import zlib from 'zlib';
import { promisify } from 'util';

const inflateRaw = promisify(zlib.inflateRaw);

// ZIP 文件格式常量
const EOCD_SIGNATURE = 0x06054b50;
const CENTRAL_DIR_SIGNATURE = 0x02014b50;
const LOCAL_FILE_SIGNATURE = 0x04034b50;

export class ZipReader {
  constructor(url) {
    this.httpReader = new HttpRangeReader(url);
    this.centralDirectory = null;
    this.files = [];
  }

  /**
   * 读取 ZIP 文件的中央目录
   */
  async readCentralDirectory() {
    // 读取文件末尾的 64KB 以查找 EOCD
    const tailSize = Math.min(65536, await this.httpReader.getContentLength());
    const tailData = await this.httpReader.readTail(tailSize);

    // 查找 EOCD 签名（从后往前找，因为可能有注释）
    const eocdOffset = this.findEOCD(tailData);
    if (eocdOffset === -1) {
      throw new Error('无法找到 ZIP 文件的 EOCD 记录');
    }

    // 解析 EOCD
    const eocd = this.parseEOCD(tailData, eocdOffset);

    // 读取中央目录
    const centralDirData = await this.httpReader.readRange(
      eocd.centralDirOffset,
      eocd.centralDirOffset + eocd.centralDirSize - 1
    );

    // 解析中央目录中的文件记录
    this.files = this.parseCentralDirectory(centralDirData, eocd.totalEntries);

    return this.files;
  }

  /**
   * 查找 EOCD 签名
   */
  findEOCD(buffer) {
    // 从后往前搜索 EOCD 签名
    for (let i = buffer.length - 22; i >= 0; i--) {
      if (buffer.readUInt32LE(i) === EOCD_SIGNATURE) {
        return i;
      }
    }
    return -1;
  }

  /**
   * 解析 EOCD 记录
   */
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

  /**
   * 解析中央目录
   */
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

      // 移动到下一个记录
      offset += 46 + fileNameLength + extraFieldLength + commentLength;
    }

    return files;
  }

  /**
   * 获取文件列表
   */
  async getFileList() {
    if (this.files.length === 0) {
      await this.readCentralDirectory();
    }
    return this.files;
  }

  /**
   * 读取本地文件头
   */
  async readLocalFileHeader(offset) {
    const headerData = await this.httpReader.readRange(offset, offset + 29);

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

  /**
   * 下载并解压单个文件
   * @param {string} fileName - 文件名
   * @returns {Promise<Buffer>} - 解压后的文件内容
   */
  async extractFile(fileName) {
    if (this.files.length === 0) {
      await this.readCentralDirectory();
    }

    const fileInfo = this.files.find(f => f.fileName === fileName);
    if (!fileInfo) {
      throw new Error(`文件不存在: ${fileName}`);
    }

    if (fileInfo.isDirectory) {
      throw new Error(`${fileName} 是一个目录`);
    }

    // 读取本地文件头以获取实际数据偏移
    const localHeader = await this.readLocalFileHeader(fileInfo.localHeaderOffset);

    // 读取压缩数据
    const compressedData = await this.httpReader.readRange(
      localHeader.dataOffset,
      localHeader.dataOffset + fileInfo.compressedSize - 1
    );

    // 解压数据
    if (fileInfo.compressionMethod === 0) {
      // 无压缩
      return compressedData;
    } else if (fileInfo.compressionMethod === 8) {
      // DEFLATE 压缩
      return await inflateRaw(compressedData);
    } else {
      throw new Error(`不支持的压缩方法: ${fileInfo.compressionMethod}`);
    }
  }

  /**
   * 部分下载文件（不解压，返回压缩数据）
   * @param {string} fileName - 文件名
   * @param {number} start - 起始字节（相对于压缩数据）
   * @param {number} end - 结束字节（相对于压缩数据）
   * @returns {Promise<Buffer>}
   */
  async downloadFileRange(fileName, start, end) {
    if (this.files.length === 0) {
      await this.readCentralDirectory();
    }

    const fileInfo = this.files.find(f => f.fileName === fileName);
    if (!fileInfo) {
      throw new Error(`文件不存在: ${fileName}`);
    }

    const localHeader = await this.readLocalFileHeader(fileInfo.localHeaderOffset);

    const actualStart = localHeader.dataOffset + start;
    const actualEnd = Math.min(
      localHeader.dataOffset + end,
      localHeader.dataOffset + fileInfo.compressedSize - 1
    );

    return await this.httpReader.readRange(actualStart, actualEnd);
  }
}
