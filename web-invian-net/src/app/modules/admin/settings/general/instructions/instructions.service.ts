import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { Instruction } from '@modules/admin/settings/general/instructions/instructions.model';
import { QueryParams, Timestamps } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class InstructionsService {
    constructor(private http: HttpClient) {}

    getAll(params?: QueryParams): Observable<ResponseI<(Instruction & Timestamps)[]>> {
        const endpoint = `instructions${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<(Instruction & Timestamps)[]>>(endpoint);
    }

    get(id: number): Observable<ResponseI<Instruction & Timestamps>> {
        const endpoint = `instructions/${id}`;
        return this.http.get<ResponseI<Instruction & Timestamps>>(endpoint);
    }

    create(data: Partial<Instruction>): Observable<ResponseI<Instruction & Timestamps>> {
        const endpoint = 'instructions';
        return this.http.post<ResponseI<Instruction & Timestamps>>(endpoint, data);
    }

    update(id: number, data: Partial<Instruction>): Observable<ResponseI<Instruction & Timestamps>> {
        const endpoint = `instructions/${id}`;
        return this.http.put<ResponseI<Instruction & Timestamps>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `instructions/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
