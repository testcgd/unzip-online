#!/usr/bin/env node

/**
 * 测试入口文件
 * 运行所有单元测试
 */

import { runTestFiles } from './testRunner.js';

console.log('HTTP Range ZIP Reader - Test Suite');
console.log('===================================\n');

runTestFiles().catch(error => {
  console.error('测试运行失败:', error);
  process.exit(1);
});
