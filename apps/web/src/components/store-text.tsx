import { createElement, createContext, memo, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ElementType, type FormEvent, type MouseEvent as ReactMouseEvent, type PointerEvent, type ReactNode } from 'react';
import { GripVertical, X } from 'lucide-react';
import { useStoreSettings } from '@/hooks/use-store-settings';
import type { StoreTextBlock, StoreTextFont, StoreTextSection, StoreTextSize } from '@/lib/store-settings';

export type StoreTextDropTarget = { id: string; before: boolean } | null;

export type StoreTextEditorContextValue = {
    selectedBlockId: string | null;
    editingBlockId: string | null;
    dropTarget: StoreTextDropTarget;
    startEditing: (id: string) => void;
    endEditing: (id: string) => void;
    recordText: (id: string, text: string) => void;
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
    'header-banner': 'Texto del banner superior',
    'nav-home': 'Enlace Inicio',
    'nav-shop': 'Enlace Explorar tienda',
    'nav-proteins': 'Enlace Proteínas',
    'nav-coming-soon': 'Enlace Próximamente',
    'nav-cart-label': 'Texto del carrito',
    'product-stock-prefix': 'Aviso de unidades disponibles',
    'product-add-to-cart': 'Botón Agregar al carrito',
    'product-buy-now': 'Botón Comprar',
    'hero-kicker': 'Subtítulo',
    'hero-title': 'Título principal',
    'store-description': 'Descripción de la tienda',
    'shipping-notice': 'Aviso de envío',
    'hero-cta': 'Botón Explorar la tienda',
    'hero-image-kicker': 'Subtítulo de portada',
    'hero-image-title': 'Texto de portada',
    'hero-image-badge': 'Etiqueta de portada',
    'hero-bottom-tagline': 'Frase debajo de portada',
    'hero-bottom-link': 'Enlace debajo de portada',
    'category-proteins-title': 'Categoría Proteínas',
    'category-proteins-subtitle': 'Descripción de Proteínas',
    'category-clothing-title': 'Categoría Ropa',
    'category-clothing-subtitle': 'Descripción de Ropa',
    'category-technology-title': 'Categoría Tecnología',
    'category-technology-subtitle': 'Descripción de Tecnología',
    'category-accessories-title': 'Categoría Accesorios',
    'category-accessories-subtitle': 'Descripción de Accesorios',
    'category-sneakers-title': 'Categoría Tenis',
    'category-sneakers-subtitle': 'Descripción de Tenis',
    'category-rows-kicker': 'Subtítulo de productos',
    'category-rows-title': 'Título de productos',
    'category-rows-link': 'Enlace de categoría',
    'category-rows-unavailable': 'Aviso de catálogo no disponible',
    'category-rows-retry': 'Enlace para volver a intentar',
    'category-rows-empty': 'Aviso de catálogo vacío',
    'coming-soon-left-label': 'Etiqueta de tarjeta EN CAMINO',
    'coming-soon-left-title': 'Texto de tarjeta EN CAMINO',
    'coming-soon-kicker': 'Subtítulo de próximos lanzamientos',
    'coming-soon-title': 'Título de próximos lanzamientos',
    'coming-soon-description': 'Descripción de próximos lanzamientos',
    'coming-soon-link': 'Enlace de próximos lanzamientos',
    'faq-title': 'Título de preguntas',
    'faq-intro': 'Descripción de preguntas',
    'faq-kicker': 'Subtítulo de preguntas',
    'faq-payment-question': 'Pregunta frecuente',
    'faq-payment-answer': 'Respuesta frecuente',
    'faq-clothing-question': 'Pregunta frecuente',
    'faq-clothing-answer': 'Respuesta frecuente',
    'faq-shipping-question': 'Pregunta frecuente',
    'faq-shipping-answer': 'Respuesta frecuente',
    'faq-supplements-question': 'Pregunta frecuente',
    'faq-supplements-answer': 'Respuesta frecuente',
    'footer-tagline': 'Texto del pie de página',
    'footer-copyright': 'Derechos de autor',
    'footer-explore-heading': 'Título Explora del pie',
    'footer-all-products': 'Enlace Todos los productos',
    'footer-proteins': 'Enlace Proteínas y deporte',
    'footer-upcoming': 'Enlace Próximos lanzamientos',
    'footer-order-heading': 'Título Tu compra del pie',
    'footer-cart': 'Enlace Mi carrito',
    'footer-payments': 'Enlace Pagos y preguntas',
    'footer-information': 'Enlace Información y privacidad',
    'footer-cookie-settings': 'Enlace Configurar cookies',
};

function textStyle(block: StoreTextBlock | undefined): CSSProperties {
    if (!block) return {};
    return {
        color: block.color,
        fontFamily: FONT_FAMILIES[block.font],
        fontSize: block.id === 'hero-title' && block.size === 'large'
            ? 'clamp(3rem, 6.7vw, 6rem)'
            : block.id === 'hero-image-title' && block.size === 'large'
                ? '22px'
                : FONT_SIZES[block.size],
        fontWeight: block.bold ? 700 : 400,
        whiteSpace: 'pre-line',
        direction: 'ltr',
    };
}

const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

function resizeTextarea(textarea: HTMLTextAreaElement) {
    textarea.style.height = 'auto';
    textarea.style.height = `${textarea.scrollHeight}px`;
}

export const StoreText = memo(function StoreText({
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
    const displayRef = useRef<HTMLElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const [editWidth, setEditWidth] = useState<number | null>(null);
    const editing = editor?.editingBlockId === id;

    useIsomorphicLayoutEffect(() => {
        if (!editing) return;
        const textarea = textareaRef.current;
        if (!textarea) return;
        resizeTextarea(textarea);
        textarea.focus();
        textarea.setSelectionRange(textarea.value.length, textarea.value.length);
    }, [editing]);

    if (!editor || !block) {
        return createElement(Element, { className, style, dir: 'ltr' }, text);
    }

    const activeEditor = editor;
    const activeBlock = block;
    const selected = activeEditor.selectedBlockId === id;
    const label = BLOCK_LABELS[id] ?? 'Texto';
    const dropBefore = activeEditor.dropTarget?.id === id && activeEditor.dropTarget.before;
    const dropAfter = activeEditor.dropTarget?.id === id && !activeEditor.dropTarget.before;
    function startEditing(event: ReactMouseEvent<HTMLDivElement>) {
        if (editing || (event.target as HTMLElement).closest('[data-store-editor-control="true"]')) return;
        const width = displayRef.current?.getBoundingClientRect().width;
        setEditWidth(width && Number.isFinite(width) ? width : null);
        activeEditor.startEditing(id);
    }

    function finishEditing(event: FormEvent<HTMLTextAreaElement>) {
        const nextText = event.currentTarget.value;
        if ((!activeBlock.fixed || nextText.trim()) && nextText !== text) activeEditor.updateText(id, nextText);
        activeEditor.endEditing(id);
    }

    return (
        <div
            data-store-block-id={id}
            data-store-editable="true"
            onClick={startEditing}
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
            {editing
                ? <textarea
                    ref={textareaRef}
                    className={`${className ?? ''} store-text-editor-input`}
                    style={{
                        ...style,
                        width: editWidth ? `${editWidth}px` : undefined,
                        minHeight: '1em',
                        height: 'auto',
                        overflow: 'hidden',
                        resize: 'none',
                        border: 0,
                        outline: 'none',
                        background: 'transparent',
                        padding: 0,
                        margin: 0,
                        textAlign: 'inherit',
                    }}
                    dir="ltr"
                    rows={1}
                    cols={Math.max(1, Math.min(120, text.split('\n').reduce((longest, line) => Math.max(longest, line.length), 0)))}
                    defaultValue={text}
                    aria-label={label}
                    data-store-editable-text="true"
                    onInput={event => {
                        resizeTextarea(event.currentTarget);
                        activeEditor.recordText(id, event.currentTarget.value);
                    }}
                    onBlur={finishEditing}
                />
                : createElement(Element, {
                    ref: displayRef,
                    className: `${className ?? ''} cursor-text`,
                    style,
                    dir: 'ltr',
                    'data-store-editable-text': 'true',
                }, text)}
        </div>
    );
});

export function StoreTextCustomBlocks({ section, className = '' }: { section: StoreTextSection; className?: string }) {
    const { settings } = useStoreSettings();
    const blocks = settings.contentBlocks
        .filter(block => !block.fixed && block.section === section)
        .sort((a, b) => a.order - b.order);
    if (!blocks.length) return null;
    return (
        <div className={className}>
            {blocks.map(block => <StoreText key={block.id} id={block.id} fallback={block.text} as="p" className="leading-7" />)}
        </div>
    );
}
