import * as path from 'path';
import { runTests } from '@vscode/test-electron';

async function main() {
    try {
        // プロジェクトルート
        const extensionDevelopmentPath = path.resolve(__dirname, '../../');
        // テストランナー（index.ts）のパス
        const extensionTestsPath = path.resolve(__dirname, './suite/index');

        // テスト用のVS Codeをダウンロードし、解凍してテストを実行
        await runTests({ extensionDevelopmentPath, extensionTestsPath });
    } catch (err) {
        console.error('Failed to run tests');
        process.exit(1);
    }
}

main();
