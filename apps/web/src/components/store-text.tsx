import { createElement, createContext, useContext, type ClipboardEvent, type CSSProperties, type ElementType, type FormEvent, type PointerEvent, type ReactNode } from 'react';
import { GripVertical, X } from 'lucide-react';
import { useStoreSettings } from '@/hooks/use-store-settings';
import type { StoreTextBlock, StoreTextFont, StoreTextSize } from '@/lib/store-settings';

export type StoreTextDropTarget = { id: string; before: boolean } | null;

export type StoreTextEditorContextValue = {
    selectedBlockId: string | null;
    dropTarget: StoreTextDropTarget;
    selectBlock: (id: string) => void;
    updateText: (id: string, text: string) => void;
    createBlockBelow: (id: string) => void;
    duplicateBlock: (id: string) => void;
    deleteBlock: (id: string) => void;
    startDragging: (id: string, event: PointerEvent<HTMLButtonElement>) => void;
    moveDragging: (event: PointerEvent<HTMLButtonElement>) => void;
    finishDragging: (event: PointerEvent<HTMLButtonElement>) => void;
};

const StoreTextEditorContext = createContext<StoreTextEditorContextValue | null>(null);

export function StoreTextEditorProvider({ value, children }: { value: StoreTextEditorContextValue; children: ReactNode }) {
    return <StoreTextEditorContext.Provider value={value}>{children}</StoreTextEditorContext.Provider>;
}

export function useOptionalStoreTextEditor() {
    return useContext(StoreTextEditorContext);
}

const FONT_FAMILIES: Record<StoreTextFont, string> = {
    archivo: "'Archivo', sans-serif",
    arial: 'Arial, sans-serif',
    georgia: 'Georgia, serif',
    system: 'system-ui, sans-serif',
    trebuchet: "'Trebuchet MS', sans-serif",
};

const FONT_SIZES: Record<StoreTextSize, string> = {
    small: '0.875rem',
    medium: '1.125rem',
    large: '2.25rem',
};

const BLOCK_LABELS: Record<string, string> = {
    'store-name': 'Nombre de la tienda',
    'hero-kicker': 'Subtítulo',
    'hero-title': 'Título principal',
    'store-description': 'Descripción de la tienda',
    'shipping-notice': 'Aviso de envío',
    'faq-title': 'Título de preguntas',
    'faq-intro': 'Descripción de preguntas',
    'faq-payment-question': 'Pregunta frecuente',
    'faq-payment-answer': 'Respuesta frecuente',
    'faq-clothing-question': 'Pregunta frecuente',
    'faq-clothing-answer': 'Respuesta frecuente',
    'faq-shipping-question': 'Pregunta frecuente',
    'faq-shipping-answer': 'Respuesta frecuente',
    'faq-supplements-question': 'Pregunta frecuente',
    'faq-supplements-answer': 'Respuesta frecuente',
    'footer-tagline': 'Texto del pie de página',
};

function textStyle(block: StoreTextBlock | undefined): CSSProperties {
    if (!block) return {};
    return {
        color: block.color,
        fontFamily: FONT_FAMILIES[block.font],
        fontSize: block.id === 'hero-title' && block.size === 'large'
            ? 'clamp(3rem, 6.7vw, 6rem)'
            : FONT_SIZES[block.size],
        fontWeight: block.bold ? 700 : 400,
        whiteSpace: 'pre-line',
    };
}

export function StoreText({
    id,
    fallback,
    as = 'span',
    className,
}: {
    id: string;
    fallback: string;
    as?: ElementType;
    className?: string;
}) {
    const { settings } = useStoreSettings();
    const editor = useOptionalStoreTextEditor();
    const block = settings.contentBlocks.find(candidate => candidate.id === id);
    const text = block?.customized ? block.text : fallback;
    const Element = as;
    const style = textStyle(block);

    if (!editor || !block) {
        return createElement(Element, { className, style }, text);
    }

    const activeEditor = editor;
    const activeBlock = block;
    const selected = activeEditor.selectedBlockId === id;
    const label = BLOCK_LABELS[id] ?? 'Texto';
    const dropBefore = activeEditor.dropTarget?.id === id && activeEditor.dropTarget.before;
    const dropAfter = activeEditor.dropTarget?.id === id && !activeEditor.dropTarget.before;

    function updateText(event: FormEvent<HTMLElement>) {
        const nextText = event.currentTarget.innerText.replace(/\r/g, '');
        if (activeBlock.fixed && !nextText.trim()) return;
        activeEditor.updateText(id, nextText);
    }

    function restoreEmptyFixedText(event: FormEvent<HTMLElement>) {
        if (activeBlock.fixed && !event.currentTarget.innerText.trim()) {
            event.currentTarget.innerText = text;
        }
    }

    function pastePlainText(event: ClipboardEvent<HTMLElement>) {
        event.preventDefault();
        const plainText = event.clipboardData.getData('text/plain');
        const selection = window.getSelection();
        if (!plainText || !selection?.rangeCount) return;
        const range = selection.getRangeAt(0);
        if (!event.currentTarget.contains(range.commonAncestorContainer)) return;
        range.deleteContents();
        const textNode = document.createTextNode(plainText);
        range.insertNode(textNode);
        range.setStartAfter(textNode);
        range.collapse(true);
        selection.removeAllRanges();
        selection.addRange(range);
        const nextText = event.currentTarget.innerText.replace(/\r/g, '');
        if (!activeBlock.fixed || nextText.trim()) activeEditor.updateText(id, nextText);
    }

    return (
        <div
            data-store-block-id={id}
            className={`group/store-text relative inline-block max-w-full rounded-sm border border-dashed px-1.5 py-1 ${selected ? 'border-primary bg-primary/5' : 'border-border/70'}`}
        >
            {dropBefore && <span aria-hidden="true" className="pointer-events-none absolute -inset-x-1 top-0 z-10 border-t-2 border-primary" />}
            {dropAfter && <span aria-hidden="true" className="pointer-events-none absolute -inset-x-1 bottom-0 z-10 border-b-2 border-primary" />}
            <span className="absolute -top-3 left-1 z-10 rounded bg-background px-1 text-[9px] font-medium leading-4 text-muted-foreground">{label}</span>
            <button
                type="button"
                data-store-editor-control="true"
                aria-label={`Mover ${label}`}
                title="Arrastra para cambiar el orden"
                className="absolute -left-4 top-1/2 z-20 flex h-8 w-6 -translate-y-1/2 touch-none items-center justify-center rounded text-muted-foreground hover:bg-muted"
                onPointerDown={event => {
                    event.preventDefault();
                    activeEditor.startDragging(id, event);
                }}
                onPointerMove={activeEditor.moveDragging}
                onPointerUp={activeEditor.finishDragging}
                onPointerCancel={activeEditor.finishDragging}
            >
                <GripVertical size={16} />
            </button>
            {activeBlock.fixed === false && selected && (
                <button
                    type="button"
                    data-store-editor-control="true"
                    aria-label="Borrar texto"
                    title="Borrar texto"
                    className="absolute -right-3 -top-3 z-20 flex h-6 w-6 items-center justify-center rounded-full border border-border bg-background text-muted-foreground shadow-sm"
                    onClick={() => activeEditor.deleteBlock(id)}
                >
                    <X size={12} />
                </button>
            )}
            {createElement(Element, {
                className: `${className ?? ''} cursor-text outline-none focus-visible:ring-2 focus-visible:ring-primary`,
                style,
                contentEditable: true,
                suppressContentEditableWarning: true,
                'data-store-editable': 'true',
                onFocus: () => activeEditor.selectBlock(id),
                onClick: () => activeEditor.selectBlock(id),
                onInput: updateText,
                onBlur: restoreEmptyFixedText,
                onPaste: pastePlainText,
            }, text)}
        </div>
    );
}
