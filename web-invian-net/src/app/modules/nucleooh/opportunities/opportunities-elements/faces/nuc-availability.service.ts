import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import {
    FaceAvailability,
    parseAvailability,
    splitRangeDatesInChunks,
} from '@invian/components/availability/availability-progress/availability.model';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { differenceInMonths, eachDayOfInterval } from 'date-fns';
import { groupBy, isArray, isNil, mergeWith } from 'lodash-es';
import { Observable, catchError, forkJoin, map, of } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class NucAvailabilityService {
    /**
     * Constructor
     */
    constructor(
        private http: HttpClient,
        private invianMessage: InvianMessagesService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Services
    // -----------------------------------------------------------------------------------------------------

    getFacesAvailability(params?: QueryParams): Observable<ResponseI<FaceAvailability[]>> {
        return this.http.get<ResponseI<FaceAvailability[]>>(
            `nucleooh/v2/advertiser/units/faces/availability${BaseUrl.setUriParams(params)}`
        );
    }

    getFacesAvailabilityHistory(params?: QueryParams): Observable<ResponseI<FaceAvailability[]>> {
        return this.http.get<ResponseI<FaceAvailability[]>>(
            `nucleooh/v2/advertiser/units/faces/availability/history${BaseUrl.setUriParams(params)}`
        );
    }

    /**
     * Compute the neccesary ranges to request both services to get the full
     * availability of the faces in the range of dates.
     * @param faces : number[] - Array of faces id that we want to get the availability
     * @param startDate : string | Date - Start date of the range
     * @param endDate : string | Date - End date of the range
     * @returns  Observable<ResponseI<{ [x: string]: FaceAvailability[] }> | null> - The response of the request of both services grouped by faces id
     */
    getFacesFullAvailability(
        faces: number[],
        startDate?: string | Date,
        endDate?: string | Date,
        fillEmptyFaces = false
    ): Observable<ResponseI<Record<string, FaceAvailability[]>> | null> {
        if (!startDate || !endDate || faces.length === 0) return of(null);

        if (differenceInMonths(new Date(endDate), new Date(startDate)) > 12) {
            return new Observable((observer) => {
                this.invianMessage.error('range_dates.maximum_12_months');
                observer.error('The range of dates is too big, the maximum range is 12 months');
            });
        }

        const { past, future } = splitRangeDatesInChunks(startDate, endDate);

        const request$: Observable<ResponseI<FaceAvailability[]> | null>[] = [];

        // There is no need to request the history availability in nucleooh
        past.forEach((rangeHistory) => {
            request$.push(
                this.getFacesAvailabilityHistory({
                    ranges: rangeHistory,
                    faces: faces,
                    sort: { date: SortDirection.ASC },
                }).pipe(
                    catchError(() => {
                        return of(null);
                    })
                )
            );
        });

        future.forEach((rangeCurrent) => {
            request$.push(
                this.getFacesAvailability({
                    ranges: rangeCurrent,
                    faces: faces,
                    sort: { date: SortDirection.ASC },
                }).pipe(
                    catchError(() => {
                        return of(null);
                    })
                )
            );
        });

        return forkJoin(request$).pipe(
            map((response: (ResponseI<FaceAvailability[]> | null)[]) => {
                const groupByFacesId: Record<string, FaceAvailability[]>[] = [];

                // Group the responses by faces id
                response.forEach((res) => {
                    if (res && res.data) {
                        const grouped = groupBy(res.data, 'units_faces_id');
                        groupByFacesId.push(grouped);
                    }
                });

                // Merge the grouped responses into a single object
                const groupByFaces = groupByFacesId.reduce((acc, obj) => {
                    return mergeWith(acc, obj, (objValue, srcValue) => {
                        if (isArray(objValue) && isArray(srcValue)) {
                            return objValue.concat(srcValue);
                        }
                        if (isArray(srcValue)) {
                            return srcValue;
                        }
                        if (isArray(objValue)) {
                            return objValue;
                        }
                        return [];
                    });
                }, {});

                // Parse the availability for each face
                Object.entries(groupByFaces).forEach(([key, value]) => {
                    groupByFaces[key] = value.map((item) => parseAvailability(item));
                });

                if (fillEmptyFaces) {
                    const eachDay: Date[] = eachDayOfInterval({
                        start: new Date(Dates.startOrEnd('start', startDate)),
                        end: new Date(Dates.startOrEnd('end', endDate)),
                    });

                    for (const face of faces) {
                        if (groupByFaces[face] && groupByFaces[face].length === eachDay.length) {
                            continue;
                        }

                        const newArray: FaceAvailability[] = new Array(eachDay.length).fill(null);

                        eachDay.forEach((day, index) => {
                            const date = Dates.format(day, DateFormat.DATE_01);

                            const found = groupByFaces[face].findIndex((item) => item.date === date);

                            if (!isNil(found) && found !== -1) {
                                newArray[index] = parseAvailability(groupByFaces[face][found]);
                                return;
                            }

                            newArray[index] = {
                                units_faces_id: face,
                                date: date,
                                available_seconds: 0,
                                available: false,
                                total_seconds: 0,
                                updated_at: Dates.format(new Date(), DateFormat.DATETIME_01),
                            };
                        });

                        groupByFaces[face] = newArray;
                    }
                }

                return {
                    code: response[0]?.code || response[1]?.code,
                    data: groupByFaces,
                    message: response[0]?.message || response[1]?.message,
                } as ResponseI<Record<string, FaceAvailability[]>>;
            })
        );
    }
}
