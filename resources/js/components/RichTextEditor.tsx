import { Text } from '@fluxui-dev/react';
import {
    Bars3BottomLeftIcon,
    BoldIcon,
    ChatBubbleLeftEllipsisIcon,
    CodeBracketIcon,
    EyeIcon,
    H2Icon,
    H3Icon,
    ItalicIcon,
    LinkIcon,
    ListBulletIcon,
    MinusIcon,
    NumberedListIcon,
    PencilSquareIcon,
    UnderlineIcon,
    XMarkIcon,
} from '@fluxui-dev/react/icons';
import { type ComponentType, type SVGProps, useEffect, useRef, useState } from 'react';

type IconComponent = ComponentType<SVGProps<SVGSVGElement>>;

const ALLOWED_TAGS = new Set([
    'p',
    'br',
    'strong',
    'b',
    'em',
    'i',
    'u',
    's',
    'h2',
    'h3',
    'ul',
    'ol',
    'li',
    'blockquote',
    'code',
    'pre',
    'a',
    'hr',
    'div',
]);

export function sanitizePostHtml(input: string): string {
    if (!input.trim()) return '';

    // Convert legacy plain-text posts (no HTML tags) into clean paragraphs.
    const hasHtml = /<\/?[a-z][\s\S]*>/i.test(input);
    const rawHtml = hasHtml
        ? input
        : input
              .split(/\n{2,}/)
              .map((p) => `<p>${escapeHtml(p).replace(/\n/g, '<br>')}</p>`)
              .join('');

    if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
        return rawHtml;
    }

    const doc = new DOMParser().parseFromString(rawHtml, 'text/html');

    function cleanNode(node: Node): void {
        const children = Array.from(node.childNodes);
        for (const child of children) {
            if (child.nodeType === Node.ELEMENT_NODE) {
                const el = child as HTMLElement;
                const tag = el.tagName.toLowerCase();

                if (!ALLOWED_TAGS.has(tag)) {
                    if (tag === 'script' || tag === 'style' || tag === 'iframe') {
                        el.remove();
                        continue;
                    }
                    const fragment = doc.createDocumentFragment();
                    while (el.firstChild) {
                        fragment.appendChild(el.firstChild);
                    }
                    el.replaceWith(fragment);
                    cleanNode(node);
                    return;
                }

                for (const attr of Array.from(el.attributes)) {
                    const name = attr.name.toLowerCase();
                    if (tag === 'a' && name === 'href') {
                        const val = attr.value.trim();
                        if (!/^(https?:|mailto:|\/)/i.test(val)) {
                            el.removeAttribute(attr.name);
                        } else {
                            el.setAttribute('rel', 'noopener noreferrer');
                            el.setAttribute('target', '_blank');
                        }
                    } else if (tag === 'a' && (name === 'rel' || name === 'target')) {
                        // Keep safe link attributes.
                    } else {
                        el.removeAttribute(attr.name);
                    }
                }

                cleanNode(el);
            }
        }
    }

    cleanNode(doc.body);
    return doc.body.innerHTML;
}

function escapeHtml(text: string): string {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function getPlainText(html: string): string {
    return html
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

export function countWords(html: string): number {
    const plain = getPlainText(html);
    if (!plain) return 0;
    return plain.split(/\s+/).length;
}

export function estimateReadingMinutes(html: string): number {
    const words = countWords(html);
    return Math.max(1, Math.ceil(words / 200));
}

interface RichTextEditorProps {
    label?: string;
    value: string;
    onChange: (html: string) => void;
    error?: string;
    placeholder?: string;
}

interface ToolbarAction {
    title: string;
    command: string;
    arg?: string;
    icon: IconComponent;
}

const toolbarGroups: ToolbarAction[][] = [
    [
        { title: 'Bold', command: 'bold', icon: BoldIcon },
        { title: 'Italic', command: 'italic', icon: ItalicIcon },
        { title: 'Underline', command: 'underline', icon: UnderlineIcon },
    ],
    [
        { title: 'Heading 2', command: 'formatBlock', arg: '<h2>', icon: H2Icon },
        { title: 'Heading 3', command: 'formatBlock', arg: '<h3>', icon: H3Icon },
        { title: 'Paragraph', command: 'formatBlock', arg: '<p>', icon: Bars3BottomLeftIcon },
    ],
    [
        { title: 'Bullet list', command: 'insertUnorderedList', icon: ListBulletIcon },
        { title: 'Numbered list', command: 'insertOrderedList', icon: NumberedListIcon },
        { title: 'Blockquote', command: 'formatBlock', arg: '<blockquote>', icon: ChatBubbleLeftEllipsisIcon },
        { title: 'Divider', command: 'insertHorizontalRule', icon: MinusIcon },
    ],
];

const STATEFUL_COMMANDS = ['bold', 'italic', 'underline', 'insertUnorderedList', 'insertOrderedList'];

function ToolbarButton({
    title,
    icon: Icon,
    active = false,
    onPress,
}: {
    title: string;
    icon: IconComponent;
    active?: boolean;
    onPress: () => void;
}) {
    return (
        <button
            type="button"
            title={title}
            aria-label={title}
            aria-pressed={active}
            onMouseDown={(e) => {
                e.preventDefault();
                onPress();
            }}
            className={`inline-flex size-8 items-center justify-center rounded-lg transition ${
                active
                    ? 'bg-accent-soft text-accent-content'
                    : 'text-zinc-500 hover:bg-zinc-200/60 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/8 dark:hover:text-white'
            }`}
        >
            <Icon className="size-4" />
        </button>
    );
}

export function RichTextEditor({
    label = 'Content',
    value,
    onChange,
    error,
    placeholder = 'Start writing your article...',
}: RichTextEditorProps) {
    const editorRef = useRef<HTMLDivElement>(null);
    const [mode, setMode] = useState<'write' | 'preview'>('write');
    const [activeCommands, setActiveCommands] = useState<string[]>([]);
    const lastSyncedRef = useRef<string>('');

    useEffect(() => {
        const el = editorRef.current;
        if (!el || mode !== 'write') return;

        if (value !== lastSyncedRef.current) {
            el.innerHTML = sanitizePostHtml(value);
            lastSyncedRef.current = value;
        }
    }, [value, mode]);

    useEffect(() => {
        function refreshActive() {
            const el = editorRef.current;
            const anchor = window.getSelection()?.anchorNode;
            if (!el || !anchor || !el.contains(anchor)) {
                setActiveCommands([]);
                return;
            }
            setActiveCommands(STATEFUL_COMMANDS.filter((command) => document.queryCommandState(command)));
        }
        document.addEventListener('selectionchange', refreshActive);
        return () => document.removeEventListener('selectionchange', refreshActive);
    }, []);

    function syncFromDom() {
        const el = editorRef.current;
        if (!el) return;
        const html = el.innerHTML;
        lastSyncedRef.current = html;
        onChange(html);
    }

    function runCommand(command: string, arg?: string) {
        editorRef.current?.focus();
        document.execCommand(command, false, arg);
        syncFromDom();
    }

    function insertLink() {
        const url = window.prompt('Enter URL (https://...)');
        if (!url) return;
        const safeUrl = /^(https?:|mailto:|\/)/i.test(url.trim()) ? url.trim() : `https://${url.trim()}`;
        runCommand('createLink', safeUrl);
    }

    function insertCodeBlock() {
        editorRef.current?.focus();
        const selection = window.getSelection()?.toString() || 'code';
        document.execCommand('insertHTML', false, `<pre><code>${escapeHtml(selection)}</code></pre>`);
        syncFromDom();
    }

    const words = countWords(value);
    const readMins = estimateReadingMinutes(value);

    const modeButton = (target: 'write' | 'preview', text: string, Icon: IconComponent) => (
        <button
            type="button"
            onClick={() => setMode(target)}
            aria-pressed={mode === target}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                mode === target
                    ? 'bg-white text-zinc-900 shadow-sm dark:bg-white/12 dark:text-white'
                    : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
            }`}
        >
            <Icon className="size-3.5" />
            {text}
        </button>
    );

    return (
        <div>
            <div className="mb-2 flex items-center justify-between gap-2">
                <label className="text-sm font-medium text-zinc-900 dark:text-white">{label}</label>
                <div className="inline-flex rounded-lg bg-zinc-100 p-0.5 dark:bg-white/6">
                    {modeButton('write', 'Write', PencilSquareIcon)}
                    {modeButton('preview', 'Preview', EyeIcon)}
                </div>
            </div>

            <div
                className={`overflow-hidden rounded-xl border bg-white transition dark:bg-zinc-950/60 ${
                    error
                        ? 'border-red-500 ring-2 ring-red-500/20'
                        : 'border-zinc-200 focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/12 dark:border-white/10'
                }`}
            >
                {mode === 'write' && (
                    <div className="sticky top-14 z-[1] flex flex-wrap items-center gap-0.5 border-b border-zinc-200/80 bg-zinc-50/95 px-2 py-1.5 backdrop-blur dark:border-white/8 dark:bg-zinc-900/95">
                        {toolbarGroups.map((group, index) => (
                            <div key={index} className="flex items-center gap-0.5">
                                {index > 0 && <span className="mx-1 h-5 w-px bg-zinc-200 dark:bg-white/10" />}
                                {group.map((action) => (
                                    <ToolbarButton
                                        key={action.title}
                                        title={action.title}
                                        icon={action.icon}
                                        active={activeCommands.includes(action.command)}
                                        onPress={() => runCommand(action.command, action.arg)}
                                    />
                                ))}
                            </div>
                        ))}

                        <span className="mx-1 h-5 w-px bg-zinc-200 dark:bg-white/10" />

                        <ToolbarButton title="Insert link" icon={LinkIcon} onPress={insertLink} />
                        <ToolbarButton title="Code block" icon={CodeBracketIcon} onPress={insertCodeBlock} />

                        <button
                            type="button"
                            title="Clear formatting"
                            onMouseDown={(e) => {
                                e.preventDefault();
                                runCommand('removeFormat');
                            }}
                            className="ms-auto inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-zinc-500 transition hover:bg-zinc-200/60 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/8 dark:hover:text-white"
                        >
                            <XMarkIcon className="size-3.5" />
                            Clear
                        </button>
                    </div>
                )}

                {mode === 'write' ? (
                    <div
                        ref={editorRef}
                        contentEditable
                        suppressContentEditableWarning
                        data-placeholder={placeholder}
                        onInput={syncFromDom}
                        className="article-prose min-h-96 px-6 py-5 text-[15px] text-zinc-900 outline-none empty:before:pointer-events-none empty:before:text-zinc-400 empty:before:content-[attr(data-placeholder)] dark:text-zinc-100"
                    />
                ) : (
                    <div
                        className="article-prose min-h-96 px-6 py-5 text-[15px] text-zinc-900 dark:text-zinc-100"
                        dangerouslySetInnerHTML={{
                            __html: sanitizePostHtml(value) || '<p class="text-zinc-400">Nothing to preview yet.</p>',
                        }}
                    />
                )}

                <div className="flex items-center justify-between gap-3 border-t border-zinc-100 bg-zinc-50/70 px-4 py-2 text-xs text-zinc-500 dark:border-white/6 dark:bg-white/2 dark:text-zinc-400">
                    <span className="hidden sm:inline">Headings, lists, quotes, links, and code supported</span>
                    <span className="ms-auto font-medium tabular-nums">
                        {words} {words === 1 ? 'word' : 'words'} &middot; ~{readMins} min read
                    </span>
                </div>
            </div>

            {error && <Text className="mt-1.5 text-sm text-red-600 dark:text-red-400">{error}</Text>}
        </div>
    );
}
