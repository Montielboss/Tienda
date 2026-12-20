import { BadgeCheck } from 'lucide-react';
import { publicPaymentNotice } from '@/data/shopping-questions';
import type { StoreSettings } from '@/lib/store-settings';

export function PaymentNotice({ settings }: { settings: StoreSettings }) {
    return (
        <aside className="flex items-start gap-3 rounded-sm border border-emerald-200 bg-emerald-50 p-4 text-emerald-950">
            <BadgeCheck size={19} className="mt-0.5 shrink-0 text-emerald-700" />
            <div className="text-xs leading-5">
                <p>{publicPaymentNotice(settings)}</p>
                {settings.payments.transfer && settings.payments.transferDetails && (
                    <p className="mt-2 border-t border-emerald-200 pt-2">{settings.payments.transferDetails}</p>
                )}
            </div>
        </aside>
    );
}
