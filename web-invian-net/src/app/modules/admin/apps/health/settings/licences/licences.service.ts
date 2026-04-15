import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';
import { HealthLicence, HealthLicenceRequest } from './licence.models';

@Injectable({
    providedIn: 'root',
})
export class LicencesService {
    /**
     * constructor
     */
    constructor(private http: HttpClient) {}

    assign(data: HealthLicenceRequest): Observable<ResponseI<HealthLicence>> {
        const endpoint = 'health/licences';
        return this.http.post<ResponseI<HealthLicence>>(endpoint, data);
    }

    unassign(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `health/licences/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    editLicence<T, M = any>(id: number, data: M): Observable<ResponseI<T>> {
        const endpoint = `health/licences/${id}`;
        return this.http.put<ResponseI<T>>(endpoint, data);
    }

    generateReport<T, M = any>(data?: M): Observable<ResponseI<T>> {
        const endpoint = 'health/reports';
        return this.http.post<ResponseI<T>>(endpoint, data);
    }
}
