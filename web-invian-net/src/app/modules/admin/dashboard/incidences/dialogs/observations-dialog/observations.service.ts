/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '@environment';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { IncidenceObservation } from '@modules/admin/dashboard/incidences/dialogs/observations-dialog/observations.model';
import { QueryParams, Timestamps } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class IncidencesObservationsService {
    constructor(private http: HttpClient) {}

    getAll(params?: QueryParams): Observable<ResponseI<(IncidenceObservation & Timestamps)[]>> {
        const endpoint = `incidences/observations${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<(IncidenceObservation & Timestamps)[]>>(endpoint);
    }

    get(id: number): Observable<ResponseI<IncidenceObservation & Timestamps>> {
        const endpoint = `incidences/observations/${id}`;
        return this.http.get<ResponseI<IncidenceObservation & Timestamps>>(endpoint);
    }

    create(data: any): Observable<ResponseI<IncidenceObservation & Timestamps>> {
        const endpoint = 'incidences/observations';
        return this.http.post<ResponseI<IncidenceObservation & Timestamps>>(endpoint, data);
    }

    update(data: any, id: number): Observable<ResponseI<IncidenceObservation & Timestamps>> {
        const endpoint = `incidences/observations/${id}`;
        return this.http.put<ResponseI<IncidenceObservation & Timestamps>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `incidences/observations/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    upload(data: FormData): Observable<ResponseI<IncidenceObservation & Timestamps>> {
        const endpoint = `${environment.uploadsUrl}/incidences/observations`;
        return this.http.post<ResponseI<IncidenceObservation & Timestamps>>(endpoint, data);
    }
}
