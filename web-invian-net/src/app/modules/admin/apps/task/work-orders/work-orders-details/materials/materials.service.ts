/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class WorkOrdersMaterialsService {
    /**
     * Constructor
     */
    constructor(private http: HttpClient) {}

    getWorkOrdersMaterials(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `task/custom/materials${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint);
    }

    getWorOrdersMaterial(id: number): Observable<ResponseI> {
        const endpoint = `task/custom/materials/${id}`;
        return this.http.get<ResponseI>(endpoint);
    }

    addWorOrdersMaterial(material: any): Observable<ResponseI> {
        const endpoint = 'task/workorders/materials';
        return this.http.post<ResponseI>(endpoint, material);
    }

    deleteWorOrdersMaterial(id: number): Observable<ResponseI> {
        const endpoint = `task/workorders/materials/${id}`;
        return this.http.delete<ResponseI>(endpoint);
    }
}
