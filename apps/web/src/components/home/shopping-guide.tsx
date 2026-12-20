import { ArrowLeftRight, ArrowUpRight, Banknote, CreditCard } from 'lucide-react';
import { StoreText, StoreTextCustomBlocks, useOptionalStoreTextEditor } from '@/components/store-text';
import { useStoreSettings } from '@/hooks/use-store-settings';
import { shoppingQuestionsFor } from '@/data/shopping-questions';

export function ShoppingGuide() {
    const { settings } = useStoreSettings();
    const editor = useOptionalStoreTextEditor();
    const questions = shoppingQuestionsFor(settings);
    const introBlocks = settings.contentBlocks
        .filter(block => block.section === 'faq-intro')
        .sort((a, b) => a.order - b.order);
    const faqBlocks = settings.contentBlocks
        .filter(block => block.section === 'faq-list')
        .sort((a, b) => a.order - b.order);

    return (
        <section id="preguntas" className="site-width pb-20">
            <div className="grid gap-10 border-t border-border pt-12 md:grid-cols-[.8fr_1.2fr]">
                <div>
                    <StoreText id="faq-kicker" fallback="COMPRA A TU RITMO" as="p" className="eyebrow mb-4 text-muted-foreground" />
                    <StoreTextCustomBlocks section="faq-kicker" className="mb-4" />
                    {introBlocks.map(block => {
                        if (block.id === 'faq-title') {
                            return <StoreText key={block.id} id={block.id} fallback={'Claro desde\nel primer clic.'} as="h2" className="section-title" />;
                        }
                        if (block.id === 'faq-intro') {
                            return <StoreText key={block.id} id={block.id} fallback="Lo que necesitas saber antes de elegir tu siguiente favorito." as="p" className="mt-5 max-w-xs text-sm leading-6" />;
                        }
                        return <StoreText key={block.id} id={block.id} fallback={block.text} as="p" className="mt-4 max-w-xs text-sm leading-6" />;
                    })}
                    <div className="mt-7 flex gap-5 text-primary">{settings.payments.card && <CreditCard size={23} strokeWidth={1.4} />}{settings.payments.cash && <Banknote size={23} strokeWidth={1.4} />}{settings.payments.transfer && <ArrowLeftRight size={23} strokeWidth={1.4} />}</div>
                </div>
                <div>
                    {faqBlocks.map(block => {
                        const question = questions.find(item => `faq-${item.id}-question` === block.id);
                        if (!question) {
                            return <StoreText key={block.id} id={block.id} fallback={block.text} as="p" className="border-b border-border py-5 text-sm leading-7" />;
                        }
                        return (
                            <details key={block.id} open={editor ? true : undefined} className="group border-b border-border py-5">
                                <summary className="flex cursor-pointer list-none items-center justify-between gap-5 text-sm font-medium">
                                    <StoreText id={block.id} fallback={question.q} />
                                    <ArrowUpRight size={17} className="shrink-0 transition-transform group-open:rotate-90" />
                                </summary>
                                <StoreText
                                    id={`faq-${question.id}-answer`}
                                    fallback={question.a}
                                    as="p"
                                    className="max-w-xl whitespace-pre-line pt-4 text-sm leading-7"
                                />
                            </details>
                        );
                    })}
                    <StoreTextCustomBlocks section="faq-answers" className="mt-4" />
                </div>
            </div>
        </section>
    );
}
