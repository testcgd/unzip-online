/**
 * 简单的测试运行器
 * 使用 Node.js 内置的 assert 模块，无需外部依赖
 */

import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

class TestRunner {
  constructor() {
    this.tests = [];
    this.suites = [];
    this.currentSuite = null;
    this.stats = {
      passed: 0,
      failed: 0,
      skipped: 0,
      total: 0
    };
  }

  describe(name, fn) {
    const suite = {
      name,
      tests: [],
      beforeEach: null,
      afterEach: null,
      beforeAll: null,
      afterAll: null
    };

    this.suites.push(suite);
    this.currentSuite = suite;

    fn();

    this.currentSuite = null;
  }

  it(name, fn) {
    const test = { name, fn, skip: false };

    if (this.currentSuite) {
      this.currentSuite.tests.push(test);
    } else {
      this.tests.push(test);
    }
  }

  skip(name, fn) {
    const test = { name, fn, skip: true };

    if (this.currentSuite) {
      this.currentSuite.tests.push(test);
    } else {
      this.tests.push(test);
    }
  }

  beforeEach(fn) {
    if (this.currentSuite) {
      this.currentSuite.beforeEach = fn;
    }
  }

  afterEach(fn) {
    if (this.currentSuite) {
      this.currentSuite.afterEach = fn;
    }
  }

  beforeAll(fn) {
    if (this.currentSuite) {
      this.currentSuite.beforeAll = fn;
    }
  }

  afterAll(fn) {
    if (this.currentSuite) {
      this.currentSuite.afterAll = fn;
    }
  }

  async runTest(test, hooks = {}) {
    if (test.skip) {
      console.log(`  ⊘ ${test.name} (skipped)`);
      this.stats.skipped++;
      return;
    }

    try {
      if (hooks.beforeEach) await hooks.beforeEach();

      await test.fn();

      if (hooks.afterEach) await hooks.afterEach();

      console.log(`  ✓ ${test.name}`);
      this.stats.passed++;
    } catch (error) {
      console.log(`  ✗ ${test.name}`);
      console.log(`    Error: ${error.message}`);
      if (error.stack) {
        const stackLines = error.stack.split('\n').slice(1, 4);
        stackLines.forEach(line => console.log(`    ${line.trim()}`));
      }
      this.stats.failed++;
    }

    this.stats.total++;
  }

  async run() {
    console.log('\n🧪 Running Tests\n');

    // Run standalone tests
    if (this.tests.length > 0) {
      console.log('Standalone Tests:');
      for (const test of this.tests) {
        await this.runTest(test);
      }
      console.log('');
    }

    // Run test suites
    for (const suite of this.suites) {
      console.log(`${suite.name}:`);

      if (suite.beforeAll) {
        try {
          await suite.beforeAll();
        } catch (error) {
          console.log(`  ✗ beforeAll hook failed: ${error.message}`);
          continue;
        }
      }

      for (const test of suite.tests) {
        await this.runTest(test, {
          beforeEach: suite.beforeEach,
          afterEach: suite.afterEach
        });
      }

      if (suite.afterAll) {
        try {
          await suite.afterAll();
        } catch (error) {
          console.log(`  ✗ afterAll hook failed: ${error.message}`);
        }
      }

      console.log('');
    }

    // Print summary
    this.printSummary();

    // Exit with error code if any tests failed
    if (this.stats.failed > 0) {
      process.exit(1);
    }
  }

  printSummary() {
    console.log('─'.repeat(50));
    console.log('Test Summary:');
    console.log(`  Total:   ${this.stats.total}`);
    console.log(`  ✓ Passed:  ${this.stats.passed}`);
    if (this.stats.failed > 0) {
      console.log(`  ✗ Failed:  ${this.stats.failed}`);
    }
    if (this.stats.skipped > 0) {
      console.log(`  ⊘ Skipped: ${this.stats.skipped}`);
    }
    console.log('─'.repeat(50));

    if (this.stats.failed === 0) {
      console.log('✅ All tests passed!\n');
    } else {
      console.log('❌ Some tests failed!\n');
    }
  }
}

// Create global test runner
const runner = new TestRunner();

// Export test functions
export const describe = runner.describe.bind(runner);
export const it = runner.it.bind(runner);
export const skip = runner.skip.bind(runner);
export const beforeEach = runner.beforeEach.bind(runner);
export const afterEach = runner.afterEach.bind(runner);
export const beforeAll = runner.beforeAll.bind(runner);
export const afterAll = runner.afterAll.bind(runner);

// Auto-run tests if this is the main module being run
export async function runTests() {
  await runner.run();
}

// Load and run all test files
export async function runTestFiles(pattern = '**/*.test.js') {
  const testFiles = [];
  const testDir = join(__dirname, '../test');

  function findTestFiles(dir) {
    const files = fs.readdirSync(dir);
    for (const file of files) {
      const fullPath = join(dir, file);
      const stat = fs.statSync(fullPath);

      if (stat.isDirectory()) {
        findTestFiles(fullPath);
      } else if (file.endsWith('.test.js')) {
        testFiles.push(fullPath);
      }
    }
  }

  findTestFiles(testDir);

  // Import all test files
  for (const file of testFiles) {
    await import(file);
  }

  // Run all tests
  await runTests();
}
