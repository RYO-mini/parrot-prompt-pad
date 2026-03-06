import * as vscode from 'vscode';
import { PromptTreeDataProvider, PromptTreeItem } from './PromptTreeDataProvider';
import { PromptFileSystemProvider } from './PromptFileSystemProvider';
import { Prompt } from './types';

export function activate(context: vscode.ExtensionContext) {
    const promptTreeDataProvider = new PromptTreeDataProvider(context);

    // ツリーデータプロバイダの登録
    vscode.window.registerTreeDataProvider('promptPadList', promptTreeDataProvider);

    // カスタムファイルシステムプロバイダの登録
    const scheme = 'parrot-prompt';
    const promptFileSystemProvider = new PromptFileSystemProvider(promptTreeDataProvider);
    context.subscriptions.push(vscode.workspace.registerFileSystemProvider(scheme, promptFileSystemProvider, { isCaseSensitive: true }));

    // プロンプトの内容を別タブで開く
    let openDisposable = vscode.commands.registerCommand('parrotPromptPad.openPrompt', async (prompt: Prompt) => {
        // ファイル名として安全な文字に変換
        const safeTitle = prompt.title.replace(/[\/\\:\*\?"<>\|]/g, '_');
        // URIをパースする（PromptFileSystemProvider内で利用する形式）
        const uri = vscode.Uri.from({
            scheme: scheme,
            path: `/${prompt.id}_${safeTitle}.md`
        });

        const document = await vscode.workspace.openTextDocument(uri);
        await vscode.window.showTextDocument(document, { preview: true });
    });

    // プロンプトをクリップボードにコピー
    let copyDisposable = vscode.commands.registerCommand('parrotPromptPad.copyPrompt', async (item: PromptTreeItem) => {
        if (item && item.prompt) {
            await vscode.env.clipboard.writeText(item.prompt.content);
            vscode.window.showInformationMessage('Copied to clipboard!');
        }
    });

    // 新規プロンプト作成
    let addDisposable = vscode.commands.registerCommand('parrotPromptPad.addPrompt', async () => {
        const title = await vscode.window.showInputBox({
            prompt: 'Enter prompt title',
            placeHolder: 'e.g. Code Review'
        });
        if (!title) return;

        // タイトルのみで空のプロンプトを作成（本文は空文字）
        const newPrompt = await promptTreeDataProvider.addPrompt(title, '');
        vscode.window.showInformationMessage(`Added prompt: "${title}"`);

        // 作成したあとに即座にエディタで開かせる
        vscode.commands.executeCommand('parrotPromptPad.openPrompt', newPrompt);
    });

    // プロンプト削除
    let deleteDisposable = vscode.commands.registerCommand('parrotPromptPad.deletePrompt', async (item: PromptTreeItem) => {
        if (item && item.prompt) {
            const answer = await vscode.window.showWarningMessage(
                `Are you sure you want to delete "${item.prompt.title}"?`,
                { modal: true },
                'Yes'
            );
            if (answer === 'Yes') {
                await promptTreeDataProvider.deletePrompt(item.prompt.id);
                vscode.window.showInformationMessage(`Deleted prompt: "${item.prompt.title}"`);
            }
        }
    });

    // プロンプト名の変更
    let renameDisposable = vscode.commands.registerCommand('parrotPromptPad.renamePrompt', async (item: PromptTreeItem) => {
        if (!item || !item.prompt) return;

        const newTitle = await vscode.window.showInputBox({
            prompt: 'Enter new title',
            value: item.prompt.title,
            placeHolder: 'e.g. Code Review'
        });

        // 未入力、キャンセル、または変更がない場合はスキップ
        if (newTitle && newTitle.trim() !== '' && newTitle !== item.prompt.title) {
            await promptTreeDataProvider.updatePromptTitle(item.prompt.id, newTitle.trim());
            vscode.window.showInformationMessage(`Renamed prompt to "${newTitle.trim()}"`);
        }
    });

    context.subscriptions.push(openDisposable, copyDisposable, addDisposable, deleteDisposable, renameDisposable);

    // テストから内部APIにアクセスできるように DataProvider を返す
    return {
        promptTreeDataProvider
    };
}

export function deactivate() {}
