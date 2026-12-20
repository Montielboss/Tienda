import { CreditCard, Banknote, ArrowLeftRight, ArrowUpRight } from 'lucide-react';
import { useStoreSettings } from '@/hooks/use-store-settings';
import { shoppingQuestionsFor } from '@/data/shopping-questions';
export function ShoppingGuide() {
    const { settings } = useStoreSettings();
    const questions = shoppingQuestionsFor(settings);
    return <section id="preguntas" className="site-width pb-20"><div className="grid gap-10 border-t border-border pt-12 md:grid-cols-[.8fr_1.2fr]"><div><p className="eyebrow mb-4 text-muted-foreground">COMPRA A TU RITMO</p><h2 className="section-title">Claro desde<br />el primer clic.</h2><p className="mt-5 max-w-xs text-sm leading-6 text-muted-foreground">Lo que necesitas saber antes de elegir tu siguiente favorito.</p><div className="mt-7 flex gap-5 text-primary">{settings.payments.card && <CreditCard size={23} strokeWidth={1.4} />}{settings.payments.cash && <Banknote size={23} strokeWidth={1.4} />}{settings.payments.transfer && <ArrowLeftRight size={23} strokeWidth={1.4} />}</div></div><div>{questions.map(({ q, a }) => <details key={q} className="group border-b border-border py-5"><summary className="flex cursor-pointer list-none items-center justify-between gap-5 text-sm font-medium">{q}<ArrowUpRight size={17} className="shrink-0 transition-transform group-open:rotate-90" /></summary><p className="max-w-xl whitespace-pre-line pt-4 text-sm leading-7 text-muted-foreground">{a}</p></details>)}</div></div></section>;
}
