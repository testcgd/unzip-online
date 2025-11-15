/**
 * ZipReader 单元测试
 */

import { describe, it, beforeAll, afterAll } from './testRunner.js';
import { ZipReader } from '../src/zipReader.js';
import { MockHttpServer, createTestZip, assertEquals, assertTrue, assertThrowsAsync } from './helpers/testUtils.js';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

describe('ZipReader', () => {
  let server;
  let testZipPath;
  let testUrl;

  const testFiles = [
    { name: 'file1.txt', content: 'Hello World', compress: true },
    { name: 'file2.txt', content: 'This is a test file', compress: true },
    { name: 'dir/file3.txt', content: 'Nested file', compress: false },
    { name: 'large.txt', content: 'A'.repeat(1000), compress: true }
  ];

  beforeAll(async () => {
    // 创建测试 ZIP 文件
    testZipPath = path.join(__dirname, 'test.zip');
    await createTestZip(testZipPath, testFiles);

    // 启动模拟 HTTP 服务器
    server = new MockHttpServer();
    await server.addFileFromDisk('/test.zip', testZipPath);
    await server.start();
    testUrl = server.getUrl('/test.zip');
  });

  afterAll(async () => {
    await server.stop();
    try {
      await fs.unlink(testZipPath);
    } catch (e) {
      // Ignore
    }
  });

  it('应该能读取文件列表', async () => {
    const zipReader = new ZipReader(testUrl);
    const files = await zipReader.getFileList();

    assertEquals(files.length, testFiles.length);
    assertEquals(files[0].fileName, 'file1.txt');
    assertEquals(files[1].fileName, 'file2.txt');
    assertEquals(files[2].fileName, 'dir/file3.txt');
    assertEquals(files[3].fileName, 'large.txt');
  });

  it('应该能识别文件属性', async () => {
    const zipReader = new ZipReader(testUrl);
    const files = await zipReader.getFileList();

    const file1 = files[0];
    assertEquals(file1.fileName, 'file1.txt');
    assertEquals(file1.isDirectory, false);
    assertTrue(file1.uncompressedSize > 0);
    assertTrue(file1.localHeaderOffset >= 0);
  });

  it('应该能识别压缩方法', async () => {
    const zipReader = new ZipReader(testUrl);
    const files = await zipReader.getFileList();

    const file1 = files.find(f => f.fileName === 'file1.txt');
    assertEquals(file1.compressionMethod, 8); // DEFLATE

    const file3 = files.find(f => f.fileName === 'dir/file3.txt');
    assertEquals(file3.compressionMethod, 0); // Store (no compression)
  });

  it('应该能提取压缩文件', async () => {
    const zipReader = new ZipReader(testUrl);
    const content = await zipReader.extractFile('file1.txt');

    assertEquals(content.toString(), 'Hello World');
  });

  it('应该能提取未压缩文件', async () => {
    const zipReader = new ZipReader(testUrl);
    const content = await zipReader.extractFile('dir/file3.txt');

    assertEquals(content.toString(), 'Nested file');
  });

  it('应该能提取大文件', async () => {
    const zipReader = new ZipReader(testUrl);
    const content = await zipReader.extractFile('large.txt');

    assertEquals(content.length, 1000);
    assertEquals(content.toString(), 'A'.repeat(1000));
  });

  it('应该能提取所有文件', async () => {
    const zipReader = new ZipReader(testUrl);
    const files = await zipReader.getFileList();

    for (const fileInfo of files) {
      const content = await zipReader.extractFile(fileInfo.fileName);
      const expectedContent = testFiles.find(f => f.name === fileInfo.fileName).content;
      assertEquals(content.toString(), expectedContent);
    }
  });

  it('应该在文件不存在时抛出异常', async () => {
    const zipReader = new ZipReader(testUrl);

    await assertThrowsAsync(
      async () => await zipReader.extractFile('nonexistent.txt'),
      '文件不存在'
    );
  });

  it('应该能部分下载文件', async () => {
    const zipReader = new ZipReader(testUrl);
    const data = await zipReader.downloadFileRange('file1.txt', 0, 10);

    assertTrue(data.length > 0);
    assertTrue(data.length <= 11);
  });

  it('应该能缓存文件列表', async () => {
    const zipReader = new ZipReader(testUrl);

    const files1 = await zipReader.getFileList();
    const files2 = await zipReader.getFileList();

    assertEquals(files1.length, files2.length);
    assertEquals(zipReader.files.length, testFiles.length);
  });

  it('应该能正确解析文件大小', async () => {
    const zipReader = new ZipReader(testUrl);
    const files = await zipReader.getFileList();

    const file1 = files.find(f => f.fileName === 'file1.txt');
    assertEquals(file1.uncompressedSize, 'Hello World'.length);

    const large = files.find(f => f.fileName === 'large.txt');
    assertEquals(large.uncompressedSize, 1000);
  });
});
