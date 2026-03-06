import * as vscode from 'vscode';
import { Prompt } from './types';
import { PromptService } from './PromptService';

export class PromptTreeDataProvider implements vscode.TreeDataProvider<PromptTreeItem> {
    private _onDidChangeTreeData: vscode.EventEmitter<PromptTreeItem | undefined | void> = new vscode.EventEmitter<PromptTreeItem | undefined | void>();
    readonly onDidChangeTreeData: vscode.Event<PromptTreeItem | undefined | void> = this._onDidChangeTreeData.event;

    constructor(private promptService: PromptService) {}

    public async addPrompt(title: string, content: string, tags?: string[]) {
        await this.promptService.addPrompt(title, content, tags);
        this.refresh();
    }

    public async deletePrompt(id: string) {
        await this.promptService.deletePrompt(id);
        this.refresh();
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
            const prompts = this.promptService.getPrompts();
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
