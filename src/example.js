/**
 * 使用示例
 * 演示如何使用 HTTP Range 读取 ZIP 文件头并部分下载
 */

import { ZipReader } from './zipReader.js';
import fs from 'fs/promises';

async function main() {
  // 示例 ZIP 文件 URL（这是一个公开的测试 ZIP 文件）
  // 你可以替换为任何支持 HTTP Range 请求的 ZIP 文件 URL
  const zipUrl = process.argv[2] || 'https://github.com/github/gitignore/archive/refs/heads/main.zip';

  console.log('📦 HTTP Range ZIP Reader 示例\n');
  console.log(`正在读取: ${zipUrl}\n`);

  try {
    // 创建 ZIP 读取器
    const zipReader = new ZipReader(zipUrl);

    // 1. 获取文件大小
    console.log('📊 获取文件信息...');
    const fileSize = await zipReader.httpReader.getContentLength();
    console.log(`   文件大小: ${(fileSize / 1024 / 1024).toFixed(2)} MB\n`);

    // 2. 读取 ZIP 文件目录（只读取文件头，不下载整个文件）
    console.log('📋 读取 ZIP 文件目录...');
    const files = await zipReader.getFileList();
    console.log(`   找到 ${files.length} 个文件/目录\n`);

    // 3. 显示前 10 个文件
    console.log('📄 文件列表（前10个）:');
    files.slice(0, 10).forEach((file, index) => {
      const size = file.isDirectory ? '' : `(${(file.uncompressedSize / 1024).toFixed(2)} KB)`;
      const type = file.isDirectory ? '📁' : '📄';
      console.log(`   ${index + 1}. ${type} ${file.fileName} ${size}`);
    });

    if (files.length > 10) {
      console.log(`   ... 还有 ${files.length - 10} 个文件\n`);
    } else {
      console.log('');
    }

    // 4. 提取第一个非目录文件（部分下载示例）
    const firstFile = files.find(f => !f.isDirectory);
    if (firstFile) {
      console.log(`⬇️  下载并解压文件: ${firstFile.fileName}`);
      console.log(`   压缩大小: ${(firstFile.compressedSize / 1024).toFixed(2)} KB`);
      console.log(`   原始大小: ${(firstFile.uncompressedSize / 1024).toFixed(2)} KB`);
      console.log(`   压缩方法: ${firstFile.compressionMethod === 0 ? '无压缩' : firstFile.compressionMethod === 8 ? 'DEFLATE' : '其他'}\n`);

      const fileContent = await zipReader.extractFile(firstFile.fileName);

      // 保存到本地
      const outputPath = `./downloaded_${firstFile.fileName.split('/').pop()}`;
      await fs.writeFile(outputPath, fileContent);
      console.log(`✅ 文件已保存到: ${outputPath}`);
      console.log(`   文件大小: ${(fileContent.length / 1024).toFixed(2)} KB\n`);
    }

    // 5. 统计信息
    const totalUncompressed = files.reduce((sum, f) => sum + f.uncompressedSize, 0);
    const totalCompressed = files.reduce((sum, f) => sum + f.compressedSize, 0);
    const compressionRatio = ((1 - totalCompressed / totalUncompressed) * 100).toFixed(2);

    console.log('📊 统计信息:');
    console.log(`   总文件数: ${files.filter(f => !f.isDirectory).length}`);
    console.log(`   总目录数: ${files.filter(f => f.isDirectory).length}`);
    console.log(`   原始总大小: ${(totalUncompressed / 1024 / 1024).toFixed(2)} MB`);
    console.log(`   压缩后大小: ${(totalCompressed / 1024 / 1024).toFixed(2)} MB`);
    console.log(`   压缩率: ${compressionRatio}%\n`);

    console.log('✨ 完成！');
    console.log('💡 提示: 整个过程中只下载了文件头和一个文件，而不是整个 ZIP 文件');

  } catch (error) {
    console.error('❌ 错误:', error.message);
    process.exit(1);
  }
}

main();
