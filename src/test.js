/**
 * 简单测试脚本
 */

import { HttpRangeReader } from './httpRangeReader.js';
import { ZipReader } from './zipReader.js';

async function testHttpRangeReader() {
  console.log('🧪 测试 HttpRangeReader...\n');

  const url = 'https://github.com/github/gitignore/archive/refs/heads/main.zip';
  const reader = new HttpRangeReader(url);

  // 测试获取文件大小
  const size = await reader.getContentLength();
  console.log(`✓ 文件大小: ${size} 字节`);

  // 测试读取前 100 字节
  const head = await reader.readRange(0, 99);
  console.log(`✓ 读取前100字节: ${head.length} 字节`);
  console.log(`  前4字节: ${head.slice(0, 4).toString('hex')}`);

  // 测试读取尾部 100 字节
  const tail = await reader.readTail(100);
  console.log(`✓ 读取尾部100字节: ${tail.length} 字节\n`);
}

async function testZipReader() {
  console.log('🧪 测试 ZipReader...\n');

  const url = 'https://github.com/github/gitignore/archive/refs/heads/main.zip';
  const zipReader = new ZipReader(url);

  // 测试读取文件列表
  const files = await zipReader.getFileList();
  console.log(`✓ 找到 ${files.length} 个文件/目录`);

  // 显示一些文件
  console.log('\n  文件示例:');
  files.slice(0, 5).forEach((file, i) => {
    console.log(`  ${i + 1}. ${file.fileName} (${file.uncompressedSize} 字节)`);
  });

  // 测试提取文件
  const firstFile = files.find(f => !f.isDirectory && f.uncompressedSize < 10000);
  if (firstFile) {
    console.log(`\n✓ 提取文件: ${firstFile.fileName}`);
    const content = await zipReader.extractFile(firstFile.fileName);
    console.log(`  解压后大小: ${content.length} 字节`);
    console.log(`  前100字符:\n  ${content.slice(0, 100).toString('utf8').replace(/\n/g, '\\n')}`);
  }

  console.log('\n');
}

async function runTests() {
  try {
    await testHttpRangeReader();
    await testZipReader();
    console.log('✅ 所有测试通过！\n');
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

runTests();
