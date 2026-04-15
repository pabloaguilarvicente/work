/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Timestamps } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class FacesService {
    public update = {
        unassigned: new Subject<void>(),
        assigned: new Subject<void>(),
    };

    constructor(private http: HttpClient) {}

    get(id: number): Observable<ResponseI<any & Timestamps>> {
        const endpoint = `units/faces/costs/${id}`;
        return this.http.get<ResponseI<any & Timestamps>>(endpoint);
    }

    create(data: any): Observable<ResponseI> {
        const endpoint = 'units/faces/costs';
        return this.http.post<ResponseI>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `units/faces/costs/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
