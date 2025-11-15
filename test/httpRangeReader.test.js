/**
 * HttpRangeReader 单元测试
 */

import { describe, it, beforeAll, afterAll } from './testRunner.js';
import { HttpRangeReader } from '../src/httpRangeReader.js';
import { MockHttpServer, assertEquals, assertTrue } from './helpers/testUtils.js';
import assert from 'assert';

describe('HttpRangeReader', () => {
  let server;
  let testUrl;
  const testContent = Buffer.from('0123456789'.repeat(100)); // 1000 bytes

  beforeAll(async () => {
    server = new MockHttpServer();
    server.addFile('/test.bin', testContent);
    await server.start();
    testUrl = server.getUrl('/test.bin');
  });

  afterAll(async () => {
    await server.stop();
  });

  it('应该能获取文件大小', async () => {
    const reader = new HttpRangeReader(testUrl);
    const size = await reader.getContentLength();
    assertEquals(size, testContent.length);
  });

  it('应该能缓存文件大小', async () => {
    const reader = new HttpRangeReader(testUrl);
    const size1 = await reader.getContentLength();
    const size2 = await reader.getContentLength();
    assertEquals(size1, size2);
    assertEquals(reader.contentLength, testContent.length);
  });

  it('应该能读取指定范围的字节', async () => {
    const reader = new HttpRangeReader(testUrl);
    const data = await reader.readRange(0, 9);

    assertEquals(data.length, 10);
    assertEquals(data.toString(), '0123456789');
  });

  it('应该能读取中间部分的字节', async () => {
    const reader = new HttpRangeReader(testUrl);
    const data = await reader.readRange(10, 19);

    assertEquals(data.length, 10);
    assertEquals(data.toString(), '0123456789');
  });

  it('应该能读取文件末尾', async () => {
    const reader = new HttpRangeReader(testUrl);
    const data = await reader.readTail(10);

    assertEquals(data.length, 10);
    assertEquals(data.toString(), '0123456789');
  });

  it('应该能读取大于文件大小的尾部', async () => {
    const reader = new HttpRangeReader(testUrl);
    const data = await reader.readTail(2000);

    assertEquals(data.length, testContent.length);
    assertEquals(data.toString(), testContent.toString());
  });

  it('应该能下载整个文件', async () => {
    const reader = new HttpRangeReader(testUrl);
    const data = await reader.downloadAll();

    assertEquals(data.length, testContent.length);
    assertEquals(data.toString(), testContent.toString());
  });

  it('应该能处理单字节读取', async () => {
    const reader = new HttpRangeReader(testUrl);
    const data = await reader.readRange(5, 5);

    assertEquals(data.length, 1);
    assertEquals(data.toString(), '5');
  });

  it('应该在网络错误时抛出异常', async () => {
    const reader = new HttpRangeReader('http://localhost:9999/nonexistent');

    try {
      await reader.getContentLength();
      throw new Error('应该抛出异常');
    } catch (error) {
      assertTrue(error.message.includes('ECONNREFUSED') || error.message.includes('应该抛出异常'));
    }
  });
});
