import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import {
    TemplateInstruction,
    TemplateInstructionRequest,
} from '@modules/admin/settings/general/templates/instructions.models';
import { QueryParams } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class InstructionsTemplatesService {
    /**
     * Constructor
     */
    constructor(private http: HttpClient) {}

    all(params?: QueryParams): Observable<PaginatedResponse<TemplateInstruction[]>> {
        const endpoint = `instructions/templates${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<TemplateInstruction[]>>(endpoint);
    }

    find(id: number, params?: QueryParams): Observable<PaginatedResponse<TemplateInstruction>> {
        const endpoint = `instructions/templates/${id}${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<TemplateInstruction>>(endpoint);
    }

    create(data: TemplateInstructionRequest): Observable<ResponseI<TemplateInstruction>> {
        const endpoint = 'instructions/templates';
        return this.http.post<ResponseI<TemplateInstruction>>(endpoint, data);
    }

    update(id: number, data: TemplateInstructionRequest): Observable<ResponseI<TemplateInstruction>> {
        const endpoint = `instructions/templates/${id}`;
        return this.http.put<ResponseI<TemplateInstruction>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `instructions/templates/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
