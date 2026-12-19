import { type FormEvent, useCallback, useState } from 'react';
import { agentHoneypotProps, agentToolProps } from '@/lib/agent-tool';

/** Name of the hidden field bots fill in and people never see. */
export const HONEYPOT_FIELD = 'company_website';

export type FormSubmissionStatus = 'idle' | 'submitting' | 'success' | 'error';

export type FormValues = Record<string, FormDataEntryValue | FormDataEntryValue[]>;

type FieldErrors = Record<string, string>;

type AgentSubmitEvent = Event & { agentInvoked?: boolean; respondWith?: (result: Promise<unknown>) => void };

type FormSubmissionOptions = {
    /**
     * Where the values go. Throw to report failure: a PocketBase validation error
     * fills `fieldErrors` per field, anything else sets `isError` alone.
     */
    submit: (values: FormValues, formData: FormData) => Promise<unknown>;
    /** Clear the inputs after a successful send. */
    resetOnSuccess?: boolean;
    /**
     * How AI agents in the visitor's browser see this form (WebMCP): `name` in
     * snake_case English, `description` saying what sending it does. The agent
     * fills the fields; the visitor still presses send.
     */
    agentTool?: { name: string; description: string };
};

const toValues = (formData: FormData): FormValues => {
    const values: FormValues = {};

    for (const key of new Set(formData.keys())) {
        const entries = formData.getAll(key);

        values[key] = entries.length > 1 ? entries : entries[0];
    }

    return values;
};

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

/** PocketBase answers a failed create with `response.data[field].message`. */
const fieldErrorsFrom = (error: unknown): FieldErrors => {
    const data = isRecord(error) && isRecord(error.response) ? error.response.data : null;

    if (!isRecord(data)) {
        return {};
    }

    return Object.fromEntries(Object.entries(data)
        .filter((entry): entry is [string, { message: string }] => isRecord(entry[1]) && typeof entry[1].message === 'string')
        .map(([field, detail]) => [field, detail.message]));
};

/** 0 when the request never reached a server (offline, blocked). */
const statusFrom = (error: unknown): number => (isRecord(error) && typeof error.status === 'number' ? error.status : 0);

const HONEYPOT_STYLE = {
    position: 'absolute',
    left: '-10000px',
    width: '1px',
    height: '1px',
    overflow: 'hidden',
} as const;

/**
 * Submit logic for any form — contact, quote, booking request, newsletter,
 * RSVP. It owns sending, status and errors; the site owns every field, label,
 * message and the layout.
 *
 *   // the public write-only collection the pocketbase skill describes
 *   const form = useFormSubmission({
 *     submit: (_values, data) => pb.collection('enquiries').create(data),
 *     agentTool: { name: 'send_enquiry', description: 'Send a message to the studio. They reply by email within a day.' },
 *   });
 *
 *   <form onSubmit={form.onSubmit} {...form.toolProps}>
 *     <input {...form.honeypotProps} />
 *     <input name="email" type="email" required aria-invalid={Boolean(form.fieldErrors.email)} />
 *     {form.fieldErrors.email && <p>{form.fieldErrors.email}</p>}
 *     <button disabled={form.isSubmitting}>…</button>
 *     {form.isSuccess && <p>…thank-you copy in the site's language…</p>}
 *   </form>
 *
 * A filled honeypot ends silently in `success` without sending anything.
 * `errorStatus` (429 rate limited, 0 offline, …) lets the error copy say what to
 * do next; write that copy yourself, in the site's language.
 */
export function useFormSubmission({ submit, resetOnSuccess = true, agentTool }: FormSubmissionOptions) {
    const [status, setStatus] = useState<FormSubmissionStatus>('idle');
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
    const [errorStatus, setErrorStatus] = useState<number | null>(null);

    const send = useCallback(async (form: HTMLFormElement, keepValues: boolean): Promise<string> => {
        const formData = new FormData(form);
        const honeypot = formData.get(HONEYPOT_FIELD);

        formData.delete(HONEYPOT_FIELD);

        if (typeof honeypot === 'string' && honeypot !== '') {
            setStatus('success');

            if (!keepValues) {
                form.reset();
            }

            return 'Sent.';
        }

        setStatus('submitting');
        setFieldErrors({});
        setErrorStatus(null);

        try {
            await submit(toValues(formData), formData);
            setStatus('success');

            if (resetOnSuccess && !keepValues) {
                form.reset();
            }

            return 'Sent.';
        } catch (error) {
            const errors = fieldErrorsFrom(error);
            setFieldErrors(errors);
            setErrorStatus(statusFrom(error));
            setStatus('error');

            const reasons = Object.entries(errors).map(([field, message]) => `${field}: ${message.replace(/\.$/, '')}`).join('; ');

            return `Not sent: ${reasons || 'the site could not send it, try again later'}.`;
        }
    }, [submit, resetOnSuccess]);

    const onSubmit = useCallback((event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const submitEvent = event.nativeEvent as AgentSubmitEvent;
        const agentInvoked = Boolean(submitEvent.agentInvoked);
        // WebMCP cancels the agent's call on a form reset, and fails it when the submit is prevented without a result.
        const sending = send(event.currentTarget, agentInvoked);

        if (agentInvoked) {
            submitEvent.respondWith?.(sending);
        }
    }, [send]);

    const reset = useCallback(() => {
        setStatus('idle');
        setFieldErrors({});
        setErrorStatus(null);
    }, []);

    return {
        onSubmit,
        status,
        isSubmitting: status === 'submitting',
        isSuccess: status === 'success',
        isError: status === 'error',
        fieldErrors,
        errorStatus,
        reset,
        toolProps: agentToolProps(agentTool),
        honeypotProps: {
            name: HONEYPOT_FIELD,
            type: 'text',
            tabIndex: -1,
            autoComplete: 'off',
            'aria-hidden': true,
            ...agentHoneypotProps,
            style: HONEYPOT_STYLE,
        },
    };
}
