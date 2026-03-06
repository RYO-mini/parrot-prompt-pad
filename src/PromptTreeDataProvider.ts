import * as vscode from 'vscode';
import { Prompt } from './types';
export class PromptTreeDataProvider implements vscode.TreeDataProvider<PromptTreeItem> {
    private _onDidChangeTreeData: vscode.EventEmitter<PromptTreeItem | undefined | void> = new vscode.EventEmitter<PromptTreeItem | undefined | void>();
    readonly onDidChangeTreeData: vscode.Event<PromptTreeItem | undefined | void> = this._onDidChangeTreeData.event;

    // データそのものの変更を通知するイベント（FileSystemProvider用）
    private _onDidChangeData: vscode.EventEmitter<void> = new vscode.EventEmitter<void>();
    readonly onDidChangeData: vscode.Event<void> = this._onDidChangeData.event;

    private prompts: Prompt[] = [];
    private readonly STORAGE_KEY = 'parrotPromptPad.prompts';

    constructor(private context: vscode.ExtensionContext) {
        this.loadPrompts();
    }

    private loadPrompts() {
        // globalState からデータを読み込む
        const storedPrompts = this.context.globalState.get<Prompt[]>(this.STORAGE_KEY);
        if (storedPrompts && storedPrompts.length > 0) {
            this.prompts = storedPrompts;
        } else {
            // 初回起動時のデフォルトデータ
            this.prompts = [
                {
                    id: '1',
                    title: 'Please review my code',
                    content: '以下のコードをレビューしてください。\n\n```typescript\n\n```',
                    tags: ['review', 'typescript']
                }
            ];
            this.savePrompts();
        }
    }

    private async savePrompts() {
        await this.context.globalState.update(this.STORAGE_KEY, this.prompts);
        this._onDidChangeData.fire(); // データ変更イベント発火
        this.refresh();
    }

    public getPrompts(): Prompt[] {
        return this.prompts;
    }

    public async addPrompt(title: string, content: string, tags: string[] = []) {
        const newPrompt: Prompt = {
            id: Date.now().toString(),
            title,
            content,
            tags
        };
        this.prompts.push(newPrompt);
        await this.savePrompts();
        return newPrompt;
    }

    public async deletePrompt(id: string) {
        this.prompts = this.prompts.filter(p => p.id !== id);
        await this.savePrompts();
    }

    public async updatePromptContent(id: string, newContent: string) {
        const prompt = this.prompts.find(p => p.id === id);
        if (prompt) {
            prompt.content = newContent;
            await this.savePrompts();
        }
    }

    public async updatePromptTitle(id: string, newTitle: string) {
        const prompt = this.prompts.find(p => p.id === id);
        if (prompt) {
            prompt.title = newTitle;
            await this.savePrompts();
        }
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
            const prompts = this.getPrompts();
            return Promise.resolve(prompts.map(prompt => new PromptTreeItem(prompt)));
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
            title: 'Open Prompt',
            arguments: [this.prompt]
        };

        // inlineアクション等を表示するためのコンテキスト値
        this.contextValue = 'promptItem';
    }
}
