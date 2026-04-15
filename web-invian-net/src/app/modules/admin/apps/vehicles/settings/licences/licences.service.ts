import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

import { VehicleLicence, VehicleLicenceRequest } from './licence.model';

@Injectable({
    providedIn: 'root',
})
export class LicencesService {
    /**
     * constructor
     */
    constructor(private http: HttpClient) {}

    assign(data: VehicleLicenceRequest): Observable<ResponseI<VehicleLicence>> {
        const endpoint = 'vehicles/licences';
        return this.http.post<ResponseI<VehicleLicence>>(endpoint, data);
    }

    unassign(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `vehicles/licences/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    editLicence<T, M = unknown>(id: number, data: M): Observable<ResponseI<T>> {
        const endpoint = `vehicles/licences/${id}`;
        return this.http.put<ResponseI<T>>(endpoint, data);
    }
}
