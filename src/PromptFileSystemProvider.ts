import * as vscode from 'vscode';
import { PromptTreeDataProvider } from './PromptTreeDataProvider';

export class PromptFileSystemProvider implements vscode.FileSystemProvider {
    private _onDidChangeFile = new vscode.EventEmitter<vscode.FileChangeEvent[]>();
    readonly onDidChangeFile: vscode.Event<vscode.FileChangeEvent[]> = this._onDidChangeFile.event;

    constructor(private promptTreeDataProvider: PromptTreeDataProvider) {
        // データ本体が変更されたら、FileSystem側にも変更を通知してエディタを最新化させる
        this.promptTreeDataProvider.onDidChangeData(() => {
            // プロンプト全てに対して一斉通知するのは重いため、今回は特に何もしないか、
            // 開かれているドキュメントをチェックして通知するなどの工夫が必要になるが、
            // 今は一旦変更イベントをそのまま受け取るだけの口を作っておく
        });
    }

    // URIからプロンプトIDを抽出するヘルパーメソッド
    private extractId(uri: vscode.Uri): string | null {
        // 例: URIの path が "/16245345_Review.md" の場合
        const match = uri.path.match(/^\/([^_]+)_(.+)\.md$/);
        return match ? match[1] : null;
    }

    watch(uri: vscode.Uri, options: { recursive: boolean; excludes: string[]; }): vscode.Disposable {
        return new vscode.Disposable(() => { });
    }

    stat(uri: vscode.Uri): vscode.FileStat {
        if (uri.path === '/') {
            return { type: vscode.FileType.Directory, ctime: Date.now(), mtime: Date.now(), size: 0 };
        }

        const id = this.extractId(uri);
        if (!id) {
            throw vscode.FileSystemError.FileNotFound(uri);
        }

        const prompt = this.promptTreeDataProvider.getPrompts().find(p => p.id === id);
        if (!prompt) {
            throw vscode.FileSystemError.FileNotFound(uri);
        }

        const buffer = Buffer.from(prompt.content, 'utf8');
        return {
            type: vscode.FileType.File,
            ctime: parseInt(prompt.id) || Date.now(),
            mtime: Date.now(), // 更新された最新時刻を返すロジックを追加してもよい
            size: buffer.byteLength
        };
    }

    readDirectory(uri: vscode.Uri): [string, vscode.FileType][] {
        if (uri.path === '/') {
            return this.promptTreeDataProvider.getPrompts().map(p => {
                const safeTitle = p.title.replace(/[\/\\:\*\?"<>\|]/g, '_');
                return [`${p.id}_${safeTitle}.md`, vscode.FileType.File];
            });
        }
        throw vscode.FileSystemError.FileNotFound(uri);
    }

    createDirectory(uri: vscode.Uri): void {
        throw vscode.FileSystemError.NoPermissions(uri);
    }

    readFile(uri: vscode.Uri): Uint8Array {
        const id = this.extractId(uri);
        if (!id) {
            throw vscode.FileSystemError.FileNotFound(uri);
        }

        const prompt = this.promptTreeDataProvider.getPrompts().find(p => p.id === id);
        if (!prompt) {
            throw vscode.FileSystemError.FileNotFound(uri);
        }

        return Buffer.from(prompt.content, 'utf8');
    }

    async writeFile(uri: vscode.Uri, content: Uint8Array, options: { create: boolean; overwrite: boolean; }): Promise<void> {
        const id = this.extractId(uri);
        if (!id) {
            throw vscode.FileSystemError.FileNotFound(uri);
        }

        const prompt = this.promptTreeDataProvider.getPrompts().find(p => p.id === id);
        if (prompt) {
            const newContent = Buffer.from(content).toString('utf8');
            await this.promptTreeDataProvider.updatePromptContent(id, newContent);

            // ファイル変更のイベントを発火
            this._onDidChangeFile.fire([{ type: vscode.FileChangeType.Changed, uri }]);
        } else {
            throw vscode.FileSystemError.FileNotFound(uri);
        }
    }

    delete(uri: vscode.Uri, options: { recursive: boolean; }): void {
        throw vscode.FileSystemError.NoPermissions(uri);
    }

    rename(oldUri: vscode.Uri, newUri: vscode.Uri, options: { overwrite: boolean; }): void {
        throw vscode.FileSystemError.NoPermissions(oldUri);
    }
}
