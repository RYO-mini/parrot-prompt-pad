import * as vscode from 'vscode';
import { PromptTreeDataProvider, PromptTreeItem } from './PromptTreeDataProvider';
import { Prompt } from './types';

export function activate(context: vscode.ExtensionContext) {
    const promptTreeDataProvider = new PromptTreeDataProvider(context);

    // ツリーデータプロバイダの登録
    vscode.window.registerTreeDataProvider('promptPadList', promptTreeDataProvider);

    // プロンプトの内容を別タブで開く（読み取り専用のドキュメント）
    let openDisposable = vscode.commands.registerCommand('parrotPromptPad.openPrompt', async (prompt: Prompt) => {
        const document = await vscode.workspace.openTextDocument({
            content: prompt.content,
            language: 'markdown'
        });
        await vscode.window.showTextDocument(document, { preview: true });
    });

    // プロンプトをクリップボードにコピー
    let copyDisposable = vscode.commands.registerCommand('parrotPromptPad.copyPrompt', async (item: PromptTreeItem) => {
        if (item && item.prompt) {
            await vscode.env.clipboard.writeText(item.prompt.content);
            vscode.window.showInformationMessage('プロンプトをクリップボードにコピーしました！');
        }
    });

    // 新規プロンプト作成（未実装、ダミー）
    let addDisposable = vscode.commands.registerCommand('parrotPromptPad.addPrompt', () => {
        vscode.window.showInformationMessage('新規プロンプト作成機能を呼び出しました（未実装）');
    });

    // プロンプト削除（未実装、ダミー）
    let deleteDisposable = vscode.commands.registerCommand('parrotPromptPad.deletePrompt', (item: PromptTreeItem) => {
        vscode.window.showInformationMessage(`プロンプト「${item?.prompt?.title}」の削除機能を呼び出しました（未実装）`);
    });

    context.subscriptions.push(openDisposable, copyDisposable, addDisposable, deleteDisposable);
}

export function deactivate() {}
