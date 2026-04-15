/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';
import { PopLicence, PopLicenceRequest } from './licences.model';

@Injectable({
    providedIn: 'root',
})
export class LicencesService {
    /**
     * constructor
     */
    constructor(private http: HttpClient) {}

    get(id: number): Observable<ResponseI<PopLicence>> {
        const endpoint = `pop/v2/licences/${id}`;
        return this.http.get<ResponseI<PopLicence>>(endpoint);
    }

    assign(data: PopLicenceRequest): Observable<ResponseI<PopLicence>> {
        const endpoint = 'pop/v2/licences';
        return this.http.post<ResponseI<PopLicence>>(endpoint, data);
    }

    unassign(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `pop/v2/licences/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    editLicence<T>(id: number, data: any): Observable<ResponseI<T>> {
        const endpoint = `pop/v2/licences/${id}`;
        return this.http.put<ResponseI<T>>(endpoint, data);
    }
}
