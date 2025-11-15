/**
 * HTTP Range 请求工具
 * 支持部分读取远程文件
 */

import https from 'https';
import http from 'http';
import { URL } from 'url';

export class HttpRangeReader {
  constructor(url) {
    this.url = url;
    this.contentLength = null;
  }

  /**
   * 获取文件大小
   */
  async getContentLength() {
    if (this.contentLength !== null) {
      return this.contentLength;
    }

    return new Promise((resolve, reject) => {
      const urlObj = new URL(this.url);
      const protocol = urlObj.protocol === 'https:' ? https : http;

      const req = protocol.request(
        this.url,
        {
          method: 'HEAD',
        },
        (res) => {
          const length = parseInt(res.headers['content-length'], 10);
          this.contentLength = length;
          resolve(length);
        }
      );

      req.on('error', reject);
      req.end();
    });
  }

  /**
   * 读取指定范围的字节
   * @param {number} start - 起始位置（包含）
   * @param {number} end - 结束位置（包含）
   * @returns {Promise<Buffer>}
   */
  async readRange(start, end) {
    return new Promise((resolve, reject) => {
      const urlObj = new URL(this.url);
      const protocol = urlObj.protocol === 'https:' ? https : http;

      const req = protocol.request(
        this.url,
        {
          method: 'GET',
          headers: {
            Range: `bytes=${start}-${end}`,
          },
        },
        (res) => {
          if (res.statusCode !== 206 && res.statusCode !== 200) {
            reject(new Error(`HTTP ${res.statusCode}: ${res.statusMessage}`));
            return;
          }

          const chunks = [];
          res.on('data', (chunk) => chunks.push(chunk));
          res.on('end', () => resolve(Buffer.concat(chunks)));
          res.on('error', reject);
        }
      );

      req.on('error', reject);
      req.end();
    });
  }

  /**
   * 读取文件末尾的字节
   * @param {number} size - 要读取的字节数
   * @returns {Promise<Buffer>}
   */
  async readTail(size) {
    const length = await this.getContentLength();
    const start = Math.max(0, length - size);
    return this.readRange(start, length - 1);
  }

  /**
   * 下载整个文件
   * @returns {Promise<Buffer>}
   */
  async downloadAll() {
    const length = await this.getContentLength();
    return this.readRange(0, length - 1);
  }
}
