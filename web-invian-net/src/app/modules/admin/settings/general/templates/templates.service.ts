import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '@environment';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { Template, TemplateElement } from '@modules/admin/settings/general/templates/templates.models';
import { QueryParams } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { UploadFile } from '@shared/models/upload-file.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class TemplatesService {
    /**
     * Constructor
     */
    constructor(private http: HttpClient) {}

    all(params?: QueryParams): Observable<PaginatedResponse<Template[]>> {
        const endpoint = `templates${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<Template[]>>(endpoint);
    }

    find(id: number, params?: QueryParams): Observable<PaginatedResponse<Template>> {
        const endpoint = `templates/${id}${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<Template>>(endpoint);
    }

    create(data: Template): Observable<ResponseI<Template>> {
        const endpoint = 'templates';
        return this.http.post<ResponseI<Template>>(endpoint, data);
    }

    update(id: number, data: Template): Observable<ResponseI<Template>> {
        const endpoint = `templates/${id}`;
        return this.http.put<ResponseI<Template>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `templates/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    uploadTemplatePreview(formData: FormData): Observable<ResponseI<UploadFile>> {
        const endpoint = `${environment.uploadsUrl}/client/template`;
        return this.http.post<ResponseI<UploadFile>>(endpoint, formData);
    }

    getTemplateElements(params?: QueryParams): Observable<ResponseI<TemplateElement[]>> {
        const endpoint = `templates/elements${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<TemplateElement[]>>(endpoint);
    }
}
