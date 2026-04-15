/* eslint-disable @typescript-eslint/no-explicit-any */
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { ExcessiveTimeComponent } from '@shared/components/dialogs/excessive-time/excessive-time.component';
import { ResponseI } from '@shared/models/response.models';
import { Observable, catchError, concatMap, from, of, switchMap, tap, throwError, toArray } from 'rxjs';

interface SendObservablesInSequenceOptions {
    timeoutMs: number;
    dialog: MatDialog;
}

export class InvianError extends Error {
    public response: ResponseI;
    constructor(data: ResponseI) {
        super(data.message);
        this.response = data;
    }
}

/**
 * Collect an array of observables and execute them in sequence. Then return an array of results from the observables which
 * can be errors or successful results.
 * The array of results will be in the same order as the array of observables.
 *
 * @note If any of the observables throws an error, the error will be caught and the response for that observable
 * will be the error.
 *
 * @example
 * const observables = [of(1), of(2), throwError(() => 'error'), of(3)];
 *
 * sendObservablesInSequence(observables).subscribe((results) => {
 *
 * })
 *
 * @param observables : Observable<T>[] - Array of observables to be executed in sequence
 * @returns Observable<T[]> - Array of results from the observables
 */

export function sendObservablesInSequence<T extends any[]>(
    observables: { [K in keyof T]: Observable<T[K]> },
    options?: SendObservablesInSequenceOptions
): Observable<T> {
    if (observables.length === 0) {
        return of([] as unknown as T);
    }

    let dialogRef: MatDialogRef<ExcessiveTimeComponent> | undefined;
    let timeoutRef: ReturnType<typeof setTimeout>;
    let remaining = observables.length;

    if (options?.dialog && options?.timeoutMs) {
        timeoutRef = setTimeout(() => {
            dialogRef = options?.dialog.open(ExcessiveTimeComponent, {
                data: { remaining, total: observables.length },
                autoFocus: false,
                panelClass: 'fuse-confirmation-dialog-panel',
            });
        }, options.timeoutMs);
    }

    return from(observables).pipe(
        concatMap((observable) => {
            const obs = observable as Observable<T[keyof T]>;
            if (options?.timeoutMs && options.dialog) {
                return obs.pipe(
                    catchError(
                        (err) =>
                            of(
                                new InvianError({
                                    message: err?.error?.message || err.message,
                                    code: 500,
                                    data: err,
                                    error: true,
                                })
                            ) as Observable<T[keyof T]>
                    ),
                    tap(() => {
                        remaining -= 1;
                        if (dialogRef) {
                            dialogRef.componentInstance.remaining = remaining;
                        }
                    })
                );
            }

            return obs.pipe(
                catchError((err) => {
                    return of(
                        new InvianError({
                            message: err?.error?.message || err.message,
                            code: 500,
                            data: err,
                            error: true,
                        })
                    ) as Observable<T[keyof T]>;
                })
            );
        }),
        toArray(),
        switchMap((results) => {
            clearTimeout(timeoutRef);

            if (dialogRef) {
                dialogRef.close();
            }

            const allFailed = results.every((r) => r instanceof InvianError);

            return allFailed
                ? throwError(
                      () =>
                          new InvianError({
                              message: 'error.description',
                              code: 500,
                              data: results,
                              error: true,
                          })
                  )
                : of(results as T);
        })
    );
}

export function getFailedRequests<T extends any[]>(results: T): T {
    return results.filter((r) => r instanceof InvianError) as T;
}

export function getSuccessfulRequests<T extends any[]>(results: T): T {
    return results.filter((r) => !(r instanceof InvianError)) as T;
}

export function splitByRequestStatus<T extends any[]>(results: T): { failed: T; successful: T } {
    return {
        failed: getFailedRequests(results),
        successful: getSuccessfulRequests(results),
    };
}
