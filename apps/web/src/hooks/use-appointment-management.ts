import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import {
    APPOINTMENT_EMAIL_LINK_PARAMS,
    type AppointmentEmailAction,
    AppointmentErrorReason,
    type AppointmentSchedule,
    type GetAppointmentResponse,
    cancelAppointment,
    getAppointment,
    getAppointmentErrorContactEmail,
    getAppointmentErrorReason,
    readAppointmentEmailLink,
    rescheduleAppointment,
} from '@/api/ecommerce-api';

export const AppointmentDialogView = {
    Closed: 'closed',
    Loading: 'loading',
    /** The link could not be used: see `errorReason`. */
    Error: 'error',
    /** The appointment is loaded: offer what `canCancel` / `canReschedule` allow. */
    Manage: 'manage',
    Cancelled: 'cancelled',
    Rescheduled: 'rescheduled',
} as const;

export type AppointmentDialogView = typeof AppointmentDialogView[keyof typeof AppointmentDialogView];

type RescheduleOptions = {
    /** `useBookingAvailability(...).selectedSlot`, verbatim. */
    newStartTime: string;
    /** `useBookingAvailability(...).timeZone`. */
    timeZone: string;
    reason?: string;
};

/**
 * The dialog the store's appointment emails open. Their cancel and reschedule
 * links land on the home page with `?open-modal=…&order-token=…`; mount the
 * dialog that uses this hook once, in `root.tsx`'s default `App` component, so
 * it opens whatever page the link lands on. It holds no markup.
 *
 *   const manage = useAppointmentManagement();
 *   const booking = useBookingAvailability({
 *     bookingEventId: manage.action === 'reschedule' ? manage.details?.appointment.booking_event?.id : null,
 *     excludeBookingId: manage.details?.appointment.id,
 *   });
 *   <Dialog open={manage.view !== 'closed'} onOpenChange={open => !open && manage.close()}>…</Dialog>
 *   manage.reschedule({ newStartTime: booking.selectedSlot, timeZone: booking.timeZone }) // 'time_unavailable' → booking.refreshSlots()
 *
 * The link's parameters are read in an effect, so nothing renders on the server,
 * and then removed from the address: the token stays in memory only.
 */
export function useAppointmentManagement() {
    const [searchParams] = useSearchParams();
    const [view, setView] = useState<AppointmentDialogView>(AppointmentDialogView.Closed);
    const [action, setAction] = useState<AppointmentEmailAction | null>(null);
    const [details, setDetails] = useState<GetAppointmentResponse | null>(null);
    const [errorReason, setErrorReason] = useState<AppointmentErrorReason | null>(null);
    const [submitError, setSubmitError] = useState<AppointmentErrorReason | null>(null);
    const [contactEmail, setContactEmail] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const orderToken = useRef<string | null>(null);

    const load = useCallback(async (token: string) => {
        setView(AppointmentDialogView.Loading);
        setErrorReason(null);

        try {
            const loaded = await getAppointment(token);

            if (orderToken.current !== token) {
                return;
            }

            setDetails(loaded);
            setContactEmail(loaded.contact_email);
            setView(AppointmentDialogView.Manage);
        } catch (loadError) {
            if (orderToken.current !== token) {
                return;
            }

            setErrorReason(getAppointmentErrorReason(loadError));
            setContactEmail(getAppointmentErrorContactEmail(loadError));
            setView(AppointmentDialogView.Error);
        }
    }, []);

    useEffect(() => {
        const link = readAppointmentEmailLink(searchParams);

        if (!link) {
            return;
        }

        // The router is not told, so searchParams keeps the old values and this effect does not run again.
        const url = new URL(window.location.href);
        APPOINTMENT_EMAIL_LINK_PARAMS.forEach(param => url.searchParams.delete(param));
        window.history.replaceState(window.history.state, '', url);

        setAction(link.action);
        setDetails(null);
        setSubmitError(null);
        orderToken.current = link.orderToken;

        if (link.orderToken) {
            load(link.orderToken);
        } else {
            setErrorReason(AppointmentErrorReason.LinkInvalid);
            setView(AppointmentDialogView.Error);
        }
    }, [searchParams, load]);

    const close = useCallback(() => {
        orderToken.current = null;
        setView(AppointmentDialogView.Closed);
        setDetails(null);
        setSubmitError(null);
    }, []);

    const submit = useCallback(async (
        change: (token: string) => Promise<AppointmentSchedule>,
        doneView: AppointmentDialogView,
    ): Promise<AppointmentErrorReason | null> => {
        const token = orderToken.current;

        if (!token) {
            return AppointmentErrorReason.LinkInvalid;
        }

        setIsSubmitting(true);
        setSubmitError(null);

        try {
            const schedule = await change(token);

            if (orderToken.current !== token) {
                return null;
            }

            setDetails(current => current && { ...current, appointment: { ...current.appointment, ...schedule } });
            setView(doneView);

            return null;
        } catch (submitFailure) {
            const reason = getAppointmentErrorReason(submitFailure);

            if (orderToken.current !== token) {
                return reason;
            }

            setSubmitError(reason);

            if (reason === AppointmentErrorReason.Failed) {
                await load(token);
            }

            return reason;
        } finally {
            setIsSubmitting(false);
        }
    }, [load]);

    /** Resolves to null once cancelled, otherwise to why it failed. */
    const cancel = useCallback(
        (reason: string) => submit(token => cancelAppointment({ orderToken: token, reason }), AppointmentDialogView.Cancelled),
        [submit],
    );

    /** Resolves to null once moved, otherwise to why it failed; on `TimeUnavailable` list the day again. */
    const reschedule = useCallback(
        ({ newStartTime, timeZone, reason }: RescheduleOptions) => submit(
            token => rescheduleAppointment({ orderToken: token, newStartTime, timeZone, reason }),
            AppointmentDialogView.Rescheduled,
        ),
        [submit],
    );

    return {
        view,
        /** The action the link named; switch it when the appointment allows the other one too. */
        action,
        setAction,
        /** The appointment and what may change, once loaded. */
        details,
        canCancel: details?.can_cancel_appointment ?? false,
        canReschedule: Boolean(details?.can_reschedule_appointment && details.appointment.booking_event),
        /** Why `view` is `error`. */
        errorReason,
        /** Why the last cancel or reschedule failed. */
        submitError,
        /** The shop's address, for an expired link or a change the dialog cannot make. */
        contactEmail,
        isSubmitting,
        cancel,
        reschedule,
        close,
    };
}
