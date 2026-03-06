import { Prompt } from './types';

// UI(VS Code)に依存しない、純粋なデータ永続化のインターフェース
export interface StorageProvider {
    get<T>(key: string): T | undefined;
    update(key: string, value: any): Promise<void>;
}

export class PromptService {
    private prompts: Prompt[] = [];
    private readonly STORAGE_KEY = 'parrotPromptPad.prompts';

    constructor(private storage: StorageProvider) {
        this.loadPrompts();
    }

    private loadPrompts() {
        const storedPrompts = this.storage.get<Prompt[]>(this.STORAGE_KEY);
        if (storedPrompts && storedPrompts.length > 0) {
            this.prompts = storedPrompts;
        } else {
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
        await this.storage.update(this.STORAGE_KEY, this.prompts);
    }

    public getPrompts(): Prompt[] {
        return this.prompts;
    }

    public async addPrompt(title: string, content: string, tags: string[] = []): Promise<Prompt> {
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

    public async deletePrompt(id: string): Promise<void> {
        this.prompts = this.prompts.filter(p => p.id !== id);
        await this.savePrompts();
    }
}
