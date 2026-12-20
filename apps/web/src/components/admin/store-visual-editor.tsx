import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import { Copy, LoaderCircle, Save, Type, X } from 'lucide-react';
import { getProducts, EcommerceApiError, type ProductListItem } from '@/api/ecommerce-api';
import { ComingSoon } from '@/components/home/coming-soon';
import { ProductCategoryRows } from '@/components/home/product-category-rows';
import { Hero } from '@/components/home/hero';
import { ShoppingGuide } from '@/components/home/shopping-guide';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { StoreSettingsPreviewProvider } from '@/hooks/use-store-settings';
import { db } from '@/lib/firebase';
import type { StoreSettings, StoreTextBlock, StoreTextFont, StoreTextSize } from '@/lib/store-settings';
import { StoreTextEditorProvider, type StoreTextDropTarget, type StoreTextEditorContextValue } from '@/components/store-text';
import { CategoryRail } from '@/components/home/category-rail';

const FONT_OPTIONS: { value: StoreTextFont; label: string }[] = [
    { value: 'archivo', label: 'Archivo' },
    { value: 'arial', label: 'Arial' },
    { value: 'georgia', label: 'Georgia' },
    { value: 'system', label: 'Sistema' },
    { value: 'trebuchet', label: 'Trebuchet' },
];

const SIZE_OPTIONS: { value: StoreTextSize; label: string }[] = [
    { value: 'small', label: 'Chico' },
    { value: 'medium', label: 'Mediano' },
    { value: 'large', label: 'Grande' },
];

const TEXT_SECTION_ORDER: StoreTextBlock['section'][] = [
    'header',
    'header-banner',
    'header-nav',
    'product-actions',
    'hero-left',
    'hero-right',
    'hero-image',
    'hero-bottom',
    'category-rail',
    'category-rows',
    'coming-soon-left',
    'coming-soon-right',
    'faq-kicker',
    'faq-intro',
    'faq-list',
    'faq-answers',
    'footer',
    'footer-links',
];

type StoreVisualEditorProps = {
    settings: StoreSettings;
    onDirtyChange: (dirty: boolean) => void;
};

function editableState(settings: StoreSettings) {
    return JSON.stringify({
        name: settings.store.name,
        description: settings.store.description,
        contentBlocks: settings.contentBlocks,
    });
}

function StoreEditorToolbar({
    block,
    settings,
    updateBlock,
    createBlock,
    duplicateBlock,
    deleteBlock,
}: {
    block: StoreTextBlock;
    settings: StoreSettings;
    updateBlock: (id: string, patch: Partial<StoreTextBlock>) => void;
    createBlock: (id: string) => void;
    duplicateBlock: (id: string) => void;
    deleteBlock: (id: string) => void;
}) {
    const colors = [...new Set([...Object.values(settings.appearance.colors), '#FFFFFF', '#000000'])];
    return (
        <div className="fixed inset-x-2 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-[55] mx-auto grid max-w-3xl gap-2 rounded-2xl border border-border bg-background/95 p-2 shadow-xl backdrop-blur">
            <div className="flex flex-wrap items-center justify-center gap-1.5">
                <button type="button" data-store-editor-control="true" className="flex h-9 items-center gap-1 rounded-lg bg-primary px-2.5 text-xs font-semibold text-primary-foreground" onClick={() => createBlock(block.id)}>
                    <Type size={14} /> + Texto
                </button>
                <label className="flex h-9 items-center gap-1 rounded-lg border border-border px-2 text-[11px]">
                    Letra
                    <select aria-label="Letra" value={block.font} onChange={event => updateBlock(block.id, { font: event.target.value as StoreTextFont })} className="max-w-24 bg-transparent text-xs">
                        {FONT_OPTIONS.map(font => <option key={font.value} value={font.value}>{font.label}</option>)}
                    </select>
                </label>
                <div className="flex h-9 items-center gap-1 rounded-lg border border-border px-1.5" role="group" aria-label="Color del texto">
                    <span className="px-1 text-[11px]">Color</span>
                    {colors.map(color => (
                        <button
                            key={color}
                            type="button"
                            data-store-editor-control="true"
                            aria-label={`Color ${color}`}
                            aria-pressed={block.color.toLowerCase() === color.toLowerCase()}
                            title={color}
                            className={`h-5 w-5 rounded-full border ${block.color.toLowerCase() === color.toLowerCase() ? 'outline outline-2 outline-primary' : 'border-border'}`}
                            style={{ backgroundColor: color }}
                            onClick={() => updateBlock(block.id, { color })}
                        />
                    ))}
                </div>
                <label className="flex h-9 items-center gap-1 rounded-lg border border-border px-2 text-[11px]">
                    Tamaño
                    <select aria-label="Tamaño" value={block.size} onChange={event => updateBlock(block.id, { size: event.target.value as StoreTextSize })} className="bg-transparent text-xs">
                        {SIZE_OPTIONS.map(size => <option key={size.value} value={size.value}>{size.label}</option>)}
                    </select>
                </label>
                <button
                    type="button"
                    data-store-editor-control="true"
                    aria-pressed={block.bold}
                    className={`h-9 rounded-lg border px-2.5 text-xs font-bold ${block.bold ? 'border-primary bg-primary/10 text-primary' : 'border-border'}`}
                    onClick={() => updateBlock(block.id, { bold: !block.bold })}
                >
                    Negrita
                </button>
                {!block.fixed && (
                    <>
                        <button type="button" data-store-editor-control="true" aria-label="Duplicar texto" title="Duplicar texto" className="flex h-9 w-9 items-center justify-center rounded-lg border border-border" onClick={() => duplicateBlock(block.id)}><Copy size={15} /></button>
                        <button type="button" data-store-editor-control="true" aria-label="Borrar texto" title="Borrar texto" className="flex h-9 w-9 items-center justify-center rounded-lg border border-border" onClick={() => deleteBlock(block.id)}><X size={15} /></button>
                    </>
                )}
            </div>
        </div>
    );
}

function PublicStorePreview({ products, unavailable }: { products: ProductListItem[]; unavailable: boolean }) {
    return (
        <div
            className="store-preview-canvas overflow-hidden rounded-xl border border-border bg-background shadow-sm"
            onClickCapture={event => {
                const target = event.target as HTMLElement;
                if (target.closest('[data-store-editor-control="true"]')) return;
                if (target.closest('[data-store-editable="true"]')) {
                    if (target.closest('a')) event.preventDefault();
                    return;
                }
                event.preventDefault();
                event.stopPropagation();
            }}
            onKeyDownCapture={event => {
                if (event.target instanceof HTMLElement && event.target.closest('[data-store-editor-control="true"]')) return;
                if (event.target instanceof HTMLElement && event.target.closest('[data-store-editable="true"]')) {
                    if (!(event.target instanceof HTMLTextAreaElement) && event.key === 'Enter' && event.target.closest('a')) event.preventDefault();
                    return;
                }
                event.preventDefault();
                event.stopPropagation();
            }}
        >
            <SiteHeader />
            <main>
                <Hero />
                <CategoryRail />
                <ProductCategoryRows products={products} unavailable={unavailable} />
                <ComingSoon />
                <ShoppingGuide />
            </main>
            <SiteFooter />
        </div>
    );
}

export function StoreVisualEditor({ settings: savedSettings, onDirtyChange }: StoreVisualEditorProps) {
    const [draft, setDraft] = useState(savedSettings);
    const [pendingText, setPendingText] = useState<{ id: string; text: string } | null>(null);
    const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
    const [editingBlockId, setEditingBlockId] = useState<string | null>(null);
    const [dropTarget, setDropTarget] = useState<StoreTextDropTarget>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [products, setProducts] = useState<ProductListItem[]>([]);
    const [productsUnavailable, setProductsUnavailable] = useState(false);
    const dragState = useRef<{ id: string; pointerId: number } | null>(null);
    const isDirty = useMemo(() => pendingText !== null || editableState(draft) !== editableState(savedSettings), [draft, pendingText, savedSettings]);
    const selectedBlock = draft.contentBlocks.find(block => block.id === selectedBlockId) ?? null;

    useEffect(() => {
        onDirtyChange(isDirty);
    }, [isDirty, onDirtyChange]);

    useEffect(() => {
        const handleBeforeUnload = (event: BeforeUnloadEvent) => {
            if (!isDirty) return;
            event.preventDefault();
            event.returnValue = '';
        };
        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, [isDirty]);

    useEffect(() => {
        let isActive = true;
        getProducts({ sort_by: 'order', order: 'ASC', exclude_types: 'subscription' })
            .then(result => {
                if (isActive) setProducts(result.products);
            })
            .catch(error => {
                if (!isActive) return;
                setProductsUnavailable(true);
                if (!(error instanceof EcommerceApiError && error.status === 404)) {
                    console.error('No se pudo cargar el catálogo de la vista previa:', error);
                }
            });
        return () => { isActive = false; };
    }, []);

    function updateBlock(id: string, patch: Partial<StoreTextBlock>) {
        setDraft(current => {
            const contentBlocks = current.contentBlocks.map(block => block.id === id ? { ...block, ...patch } : block);
            const store = id === 'store-name' && typeof patch.text === 'string'
                ? { ...current.store, name: patch.text }
                : id === 'store-description' && typeof patch.text === 'string'
                    ? { ...current.store, description: patch.text }
                    : current.store;
            return { ...current, store, contentBlocks };
        });
        setMessage('');
        setError('');
    }

    function moveIntoOrder(newBlock: StoreTextBlock, anchorId: string, after: boolean) {
        setDraft(current => {
            const anchor = current.contentBlocks.find(block => block.id === anchorId);
            if (!anchor) return current;
            const section = anchor.section === 'faq-answers' ? 'faq-list' : anchor.section;
            let insertionAnchorId = anchorId;
            if (anchor.section === 'faq-answers') {
                const questionId = anchor.id.replace('-answer', '-question');
                if (current.contentBlocks.some(block => block.id === questionId)) insertionAnchorId = questionId;
            }
            const siblings = current.contentBlocks
                .filter(block => block.section === section && block.id !== newBlock.id)
                .sort((a, b) => a.order - b.order);
            const anchorIndex = siblings.findIndex(block => block.id === insertionAnchorId);
            const insertionIndex = anchorIndex < 0 ? siblings.length : anchorIndex + (after ? 1 : 0);
            siblings.splice(insertionIndex, 0, { ...newBlock, section });
            const blocks = [...current.contentBlocks.filter(block => block.section !== section), ...siblings.map((block, index) => ({ ...block, order: index }))];
            return { ...current, contentBlocks: blocks };
        });
    }

    function createBlockBelow(id: string) {
        const selected = draft.contentBlocks.find(block => block.id === id);
        if (!selected || draft.contentBlocks.filter(block => !block.fixed).length >= 100) return;
        const newBlock: StoreTextBlock = {
            ...selected,
            id: `custom-${crypto.randomUUID()}`,
            text: 'Escribe tu texto aquí',
            fixed: false,
            customized: true,
        };
        moveIntoOrder(newBlock, id, true);
        setSelectedBlockId(newBlock.id);
        setEditingBlockId(newBlock.id);
    }

    function duplicateBlock(id: string) {
        const selected = draft.contentBlocks.find(block => block.id === id);
        if (!selected || selected.fixed || draft.contentBlocks.filter(block => !block.fixed).length >= 100) return;
        const copy: StoreTextBlock = {
            ...selected,
            id: `custom-${crypto.randomUUID()}`,
            fixed: false,
            customized: true,
        };
        moveIntoOrder(copy, id, true);
        setSelectedBlockId(copy.id);
        setEditingBlockId(copy.id);
    }

    function deleteBlock(id: string) {
        const block = draft.contentBlocks.find(candidate => candidate.id === id);
        if (!block || block.fixed) return;
        setDraft(current => ({
            ...current,
            contentBlocks: current.contentBlocks
                .filter(candidate => candidate.id !== id)
                .map(candidate => candidate.section === block.section && candidate.order > block.order
                    ? { ...candidate, order: candidate.order - 1 }
                    : candidate),
        }));
        setSelectedBlockId(null);
        setEditingBlockId(null);
        setPendingText(current => current?.id === id ? null : current);
    }

    function startDragging(id: string, event: PointerEvent<HTMLButtonElement>) {
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        const dragId = id.endsWith('-answer') ? id.replace('-answer', '-question') : id;
        dragState.current = { id: dragId, pointerId: event.pointerId };
        event.currentTarget.setPointerCapture(event.pointerId);
        setSelectedBlockId(dragId);
    }

    function moveDragging(event: PointerEvent<HTMLButtonElement>) {
        const activeDrag = dragState.current;
        if (!activeDrag || activeDrag.pointerId !== event.pointerId) return;
        const target = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-store-block-id]');
        const rawTargetId = target?.getAttribute('data-store-block-id');
        const targetId = rawTargetId?.endsWith('-answer') ? rawTargetId.replace('-answer', '-question') : rawTargetId;
        if (!target || !targetId || targetId === activeDrag.id) return;
        const dragged = draft.contentBlocks.find(block => block.id === activeDrag.id);
        const hovered = draft.contentBlocks.find(block => block.id === targetId);
        if (!dragged || !hovered || dragged.section !== hovered.section) return;
        const bounds = target.getBoundingClientRect();
        setDropTarget({ id: targetId, before: event.clientY < bounds.top + bounds.height / 2 });
    }

    function finishDragging(event: PointerEvent<HTMLButtonElement>) {
        const activeDrag = dragState.current;
        if (!activeDrag || activeDrag.pointerId !== event.pointerId) return;
        const target = dropTarget;
        dragState.current = null;
        setDropTarget(null);
        if (!target || target.id === activeDrag.id) return;
        setDraft(current => {
            const dragged = current.contentBlocks.find(block => block.id === activeDrag.id);
            const hovered = current.contentBlocks.find(block => block.id === target.id);
            if (!dragged || !hovered || dragged.section !== hovered.section) return current;
            const siblings = current.contentBlocks
                .filter(block => block.section === dragged.section && block.id !== dragged.id)
                .sort((a, b) => a.order - b.order);
            const targetIndex = siblings.findIndex(block => block.id === hovered.id);
            if (targetIndex < 0) return current;
            siblings.splice(targetIndex + (target.before ? 0 : 1), 0, dragged);
            const ordered = siblings.map((block, index) => ({ ...block, order: index }));
            return {
                ...current,
                contentBlocks: [...current.contentBlocks.filter(block => block.section !== dragged.section), ...ordered],
            };
        });
    }

    const editorActionsRef = useRef<Pick<StoreTextEditorContextValue, 'startEditing' | 'endEditing' | 'recordText' | 'updateText' | 'createBlockBelow' | 'duplicateBlock' | 'deleteBlock' | 'startDragging' | 'moveDragging' | 'finishDragging'> | null>(null);
    editorActionsRef.current = {
        startEditing: id => {
            if (pendingText && pendingText.id !== id) {
                const pendingBlock = draft.contentBlocks.find(block => block.id === pendingText.id);
                if (pendingBlock && (!pendingBlock.fixed || pendingText.text.trim()) && pendingBlock.text !== pendingText.text) {
                    updateBlock(pendingText.id, { text: pendingText.text, customized: true });
                }
                setPendingText(null);
            }
            setSelectedBlockId(id);
            setEditingBlockId(id);
        },
        endEditing: id => {
            setEditingBlockId(current => current === id ? null : current);
            setPendingText(current => current?.id === id ? null : current);
        },
        recordText: (id, text) => setPendingText({ id, text }),
        updateText: (id, text) => updateBlock(id, { text, customized: true }),
        createBlockBelow,
        duplicateBlock,
        deleteBlock,
        startDragging,
        moveDragging,
        finishDragging,
    };
    const editorValue = useMemo<StoreTextEditorContextValue>(() => ({
        selectedBlockId,
        editingBlockId,
        dropTarget,
        startEditing: id => editorActionsRef.current?.startEditing(id),
        endEditing: id => editorActionsRef.current?.endEditing(id),
        recordText: (id, text) => editorActionsRef.current?.recordText(id, text),
        updateText: (id, text) => editorActionsRef.current?.updateText(id, text),
        createBlockBelow: id => editorActionsRef.current?.createBlockBelow(id),
        duplicateBlock: id => editorActionsRef.current?.duplicateBlock(id),
        deleteBlock: id => editorActionsRef.current?.deleteBlock(id),
        startDragging: (id, event) => editorActionsRef.current?.startDragging(id, event),
        moveDragging: event => editorActionsRef.current?.moveDragging(event),
        finishDragging: event => editorActionsRef.current?.finishDragging(event),
    }), [selectedBlockId, editingBlockId, dropTarget]);

    async function saveChanges() {
        setError('');
        setMessage('');
        const draftToSave = pendingText
            ? {
                ...draft,
                store: pendingText.id === 'store-name'
                    ? { ...draft.store, name: pendingText.text }
                    : pendingText.id === 'store-description'
                        ? { ...draft.store, description: pendingText.text }
                        : draft.store,
                contentBlocks: draft.contentBlocks.map(block => (
                    block.id === pendingText.id && (!block.fixed || pendingText.text.trim())
                        ? { ...block, text: pendingText.text, customized: true }
                        : block
                )),
            }
            : draft;
        setDraft(draftToSave);
        setPendingText(null);
        setEditingBlockId(null);

        if (draftToSave.contentBlocks.some(block => block.fixed && !block.text.trim())) {
            setError('Los textos fijos no pueden quedar vacíos.');
            return;
        }
        if (draftToSave.contentBlocks.some(block => block.text.length > 3000)) {
            setError('Cada texto debe tener 3,000 caracteres o menos.');
            return;
        }

        const store = {
            ...draftToSave.store,
            name: draftToSave.store.name.trim(),
            description: draftToSave.store.description.trim(),
        };
        const contentBlocks = draftToSave.contentBlocks.map(block => ({
            ...block,
            ...(block.id === 'store-name' ? { text: store.name } : {}),
            ...(block.id === 'store-description' ? { text: store.description } : {}),
        })).sort((a, b) => TEXT_SECTION_ORDER.indexOf(a.section) - TEXT_SECTION_ORDER.indexOf(b.section) || a.order - b.order);
        setIsSaving(true);
        try {
            await setDoc(doc(db, 'settings', 'store-config'), { store, contentBlocks }, { merge: true });
            const savedDraft = { ...draftToSave, store, contentBlocks };
            setDraft(savedDraft);
            setMessage('Cambios guardados. La tienda pública ya está actualizada.');
        } catch (saveError) {
            setError(saveError instanceof Error ? saveError.message : 'No se pudieron guardar los cambios.');
        } finally {
            setIsSaving(false);
        }
    }

    function cancelChanges() {
        setDraft(savedSettings);
        setPendingText(null);
        setSelectedBlockId(null);
        setEditingBlockId(null);
        setError('');
        setMessage('Se descartaron los cambios sin guardar.');
    }

    return (
        <StoreSettingsPreviewProvider settings={draft}>
            <StoreTextEditorProvider value={editorValue}>
                <div className="grid gap-3">
                    <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                        <p>Toca un texto para editarlo. Los botones y productos están desactivados en esta vista.</p>
                        {isDirty && <span className="inline-flex items-center gap-1 font-semibold text-amber-700"><span className="h-2 w-2 rounded-full bg-amber-500" /> Sin guardar</span>}
                    </div>
                    {error && <p role="alert" className="rounded-lg border border-destructive/40 bg-background p-3 text-sm text-destructive">{error}</p>}
                    {message && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}

                    <div className="fixed right-2 top-2 z-[55] flex items-center gap-2">
                        <button type="button" className="flex min-h-11 items-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white shadow-lg disabled:opacity-60 sm:px-4 sm:text-sm" disabled={!isDirty || isSaving} onClick={saveChanges}>
                            {isSaving ? <LoaderCircle size={16} className="animate-spin" /> : <Save size={16} />}
                            <span>{isSaving ? 'Guardando…' : 'Guardar cambios'}</span>
                            {isDirty && <span aria-label="Cambios sin guardar" className="h-2 w-2 rounded-full bg-amber-300" />}
                        </button>
                        <button type="button" className="flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-background px-3 text-xs font-semibold shadow-lg sm:px-4 sm:text-sm" disabled={!isDirty || isSaving} onClick={cancelChanges}>
                            <X size={16} /> Cancelar
                        </button>
                    </div>

                    <PublicStorePreview products={products} unavailable={productsUnavailable} />
                    {selectedBlock && <StoreEditorToolbar block={selectedBlock} settings={draft} updateBlock={updateBlock} createBlock={createBlockBelow} duplicateBlock={duplicateBlock} deleteBlock={deleteBlock} />}
                </div>
            </StoreTextEditorProvider>
        </StoreSettingsPreviewProvider>
    );
}
