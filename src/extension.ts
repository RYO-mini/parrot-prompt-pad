import * as vscode from 'vscode';
import { PromptTreeDataProvider, PromptTreeItem } from './PromptTreeDataProvider';
import { PromptService, StorageProvider } from './PromptService';
import { Prompt } from './types';

export function activate(context: vscode.ExtensionContext) {
    // VS CodeのglobalStateをStorageProviderとしてラップする
    const vscodeStorage: StorageProvider = {
        get: <T>(key: string): T | undefined => {
            return context.globalState.get<T>(key);
        },
        update: async (key: string, value: any): Promise<void> => {
            await context.globalState.update(key, value);
        }
    };

    const promptService = new PromptService(vscodeStorage);
    // 型エラー解消：正しく promptService を渡して初期化
    const promptTreeDataProvider = new PromptTreeDataProvider(promptService);

    // ツリーデータプロバイダの登録
    vscode.window.registerTreeDataProvider('promptPadList', promptTreeDataProvider);

    // 読み取り専用のドキュメントを提供するプロバイダを登録
    const scheme = 'parrot-prompt';
    const promptContentProvider = new class implements vscode.TextDocumentContentProvider {
        private _onDidChange = new vscode.EventEmitter<vscode.Uri>();
        get onDidChange() { return this._onDidChange.event; }

        public update(uri: vscode.Uri) {
            this._onDidChange.fire(uri);
        }

        provideTextDocumentContent(uri: vscode.Uri): string {
            // URIのクエリパラメータから内容を復元する
            return decodeURIComponent(uri.query);
        }
    };
    context.subscriptions.push(vscode.workspace.registerTextDocumentContentProvider(scheme, promptContentProvider));

    // プロンプトの内容を別タブで開く（読み取り専用のドキュメント）
    let openDisposable = vscode.commands.registerCommand('parrotPromptPad.openPrompt', async (prompt: Prompt) => {
        // タイトルをファイル名のように扱い、クエリにコンテンツを含める
        const safeTitle = encodeURIComponent(prompt.title);
        const uri = vscode.Uri.parse(`${scheme}:${safeTitle}.md?${encodeURIComponent(prompt.content)}`);

        // 内容が更新されている可能性に備えてURIへの変更を通知
        promptContentProvider.update(uri);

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

        const content = await vscode.window.showInputBox({
            prompt: 'Enter prompt content',
            placeHolder: 'Any text to copy...'
        });
        if (content === undefined) return; // キャンセル時は undefined (空文字は許容)

        await promptTreeDataProvider.addPrompt(title, content);
        vscode.window.showInformationMessage(`Added prompt: "${title}"`);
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

    context.subscriptions.push(openDisposable, copyDisposable, addDisposable, deleteDisposable);
}

export function deactivate() {}
