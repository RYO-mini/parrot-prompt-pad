import * as vscode from 'vscode';
import { Prompt } from './types';

export class PromptTreeDataProvider implements vscode.TreeDataProvider<PromptTreeItem> {
    private _onDidChangeTreeData: vscode.EventEmitter<PromptTreeItem | undefined | void> = new vscode.EventEmitter<PromptTreeItem | undefined | void>();
    readonly onDidChangeTreeData: vscode.Event<PromptTreeItem | undefined | void> = this._onDidChangeTreeData.event;

    // ダミーデータ
    private prompts: Prompt[] = [
        {
            id: '1',
            title: 'コードレビューお願い',
            content: '以下のコードをレビューしてください。\n\n```typescript\n\n```',
            tags: ['review', 'typescript']
        },
        {
            id: '2',
            title: 'リファクタリング案',
            content: 'このコードのより良い実装やリファクタリング案をいくつか提示してください。',
            tags: ['refactor']
        },
        {
            id: '3',
            title: 'テストコード生成',
            content: '以下のコンポーネントのJestによるユニットテストコードを出力してください。',
            tags: ['test']
        }
    ];

    constructor(private context: vscode.ExtensionContext) {
        // 将来的に globalState から読み込む処理をここに追加します
    }

    refresh(): void {
        this._onDidChangeTreeData.fire();
    }

    getTreeItem(element: PromptTreeItem): vscode.TreeItem {
        return element;
    }

    getChildren(element?: PromptTreeItem): Thenable<PromptTreeItem[]> {
        if (element) {
            // 階層構造は持たせないため、子要素はない
            return Promise.resolve([]);
        } else {
            return Promise.resolve(this.prompts.map(prompt => new PromptTreeItem(prompt)));
        }
    }
}

export class PromptTreeItem extends vscode.TreeItem {
    constructor(
        public readonly prompt: Prompt
    ) {
        super(prompt.title, vscode.TreeItemCollapsibleState.None);

        this.tooltip = this.prompt.content;
        this.description = this.prompt.tags.join(', ');

        // アイテムクリック時にプロンプトの内容を開くコマンド
        this.command = {
            command: 'parrotPromptPad.openPrompt',
            title: 'プロンプトを開く',
            arguments: [this.prompt]
        };

        // inlineアクション等を表示するためのコンテキスト値
        this.contextValue = 'promptItem';
    }
}
