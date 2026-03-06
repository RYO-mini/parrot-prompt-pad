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

    test('プロンプトが編集可能であり、保存するとデータが反映されること', async () => {
        // 拡張機能APIから内部サービスを取得
        const ext = vscode.extensions.getExtension<{ promptTreeDataProvider: any }>('ryotakomatsu.parrot-prompt-pad');
        const api = await ext?.activate();
        const dataProvider = api?.promptTreeDataProvider;

        assert.ok(dataProvider, 'Internal dataProvider should be accessible');

        // テスト用データを作成（本文入力スキップ機能に合わせて新規作成テストも兼ねる）
        const testTitle = 'Editable Test Prompt';
        const dummyPrompt = await dataProvider.addPrompt(testTitle, '');

        // URIを構築して開く
        const safeTitle = dummyPrompt.title.replace(/[\/\\:\*\?"<>\|]/g, '_');
        const uri = vscode.Uri.from({ scheme: 'parrot-prompt', path: `/${dummyPrompt.id}_${safeTitle}.md` });

        const document = await vscode.workspace.openTextDocument(uri);
        const editor = await vscode.window.showTextDocument(document);

        // 初期ロード状態では未保存(dirty)ではない、かつ内容は空文字である
        assert.strictEqual(document.isDirty, false, 'Document should be clean on first load');
        assert.strictEqual(document.getText(), '', 'Initial content should be empty');

        // エディタを通じて内容を編集する
        await editor.edit(editBuilder => {
            editBuilder.insert(new vscode.Position(0, 0), 'Appended Text!');
        });

        // 少し待機
        await new Promise(resolve => setTimeout(resolve, 200));

        // 編集後は未保存(dirty)になること
        assert.strictEqual(document.isDirty, true, 'Document should be dirty after edit');

        // 保存コマンドを発行
        const success = await document.save();
        assert.ok(success, 'Document save should succeed');

        // 少し待機
        await new Promise(resolve => setTimeout(resolve, 200));

        // 保存後は未保存(dirty)ではなくなる
        assert.strictEqual(document.isDirty, false, 'Document should be clean after save');

        // 実際にData Provider側 (globalState相当) が更新されているか確認
        const updatedPrompt = dataProvider.getPrompts().find((p: any) => p.id === dummyPrompt.id);
        assert.strictEqual(updatedPrompt.content, 'Appended Text!', 'Service content should be updated');

        // ==== 追加: タイトル変更(リネーム)の部分のテスト ====
        await dataProvider.updatePromptTitle(dummyPrompt.id, 'Renamed Test Prompt');
        const renamedPrompt = dataProvider.getPrompts().find((p: any) => p.id === dummyPrompt.id);
        assert.strictEqual(renamedPrompt.title, 'Renamed Test Prompt', 'Service title should be successfully renamed');
    });
});
