import * as assert from 'assert';
import * as vscode from 'vscode';

suite('Extension Test Suite', () => {
    vscode.window.showInformationMessage('Start all tests.');

    test('拡張機能が正しくアクティベートされること', async () => {
        // package.jsonのnameからIDを取得 (publisherがある場合は publisher.name)
        const ext = vscode.extensions.getExtension('ryotakomatsu.parrot-prompt-pad');

        // テスト環境では拡張機能がまだアクティベートされていない可能性があるので明示的に呼ぶ
        if (!ext?.isActive) {
            await ext?.activate();
        }

        assert.ok(ext?.isActive, 'Extension should be activated');
    });

    test('プロンプトがVirtual Documentとして開かれ、未保存扱いにならないこと', async () => {
        const dummyPrompt = {
            id: 'test-1',
            title: 'Test Prompt Title',
            content: 'This is test content',
            tags: []
        };

        // 開く前のドキュメント数を記録
        const initialDocCount = vscode.workspace.textDocuments.length;

        // コマンドを実行してプロンプトを開く
        await vscode.commands.executeCommand('parrotPromptPad.openPrompt', dummyPrompt);

        // 少し待機（ドキュメントが開かれるまで）
        await new Promise(resolve => setTimeout(resolve, 500));

        // ドキュメント数が増えていることを確認
        const documents = vscode.workspace.textDocuments;
        assert.ok(documents.length > initialDocCount, 'A new document should be opened');

        // アクティブなエディタがVirtual Document（parrot-promptスキーム）であることを確認
        const activeEditor = vscode.window.activeTextEditor;
        assert.ok(activeEditor, 'There should be an active editor');
        assert.strictEqual(activeEditor.document.uri.scheme, 'parrot-prompt', 'Document scheme should be parrot-prompt');

        // 未保存（isDirty）ではないことを確認
        assert.strictEqual(activeEditor.document.isDirty, false, 'Virtual document should not be marked as dirty/unsaved');

        // 文字列が正しく表示されているか確認
        const text = activeEditor.document.getText();
        assert.strictEqual(text, 'This is test content', 'Document content should match');
    });
});
