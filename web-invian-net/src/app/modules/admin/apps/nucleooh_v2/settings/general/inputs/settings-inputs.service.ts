import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';
import { SettingsInput } from './settings-inputs.model';

@Injectable({
    providedIn: 'root',
})
export class SettingsInputsService {
    constructor(private http: HttpClient) {}

    get(id: number): Observable<ResponseI<SettingsInput>> {
        const endpoint = `nucleooh/v2/inputs/${id}`;
        return this.http.get<ResponseI<SettingsInput>>(endpoint);
    }
    getAll(params?: QueryParams): Observable<ResponseI<SettingsInput[]>> {
        const endpoint = `nucleooh/v2/inputs${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<SettingsInput[]>>(endpoint);
    }

    create(value: Partial<SettingsInput>): Observable<ResponseI<SettingsInput>> {
        const endpoint = 'nucleooh/v2/inputs';
        return this.http.post<ResponseI<SettingsInput>>(endpoint, value);
    }

    update(id: number, value: Partial<SettingsInput>): Observable<ResponseI<SettingsInput>> {
        const endpoint = `nucleooh/v2/inputs/${id}`;
        return this.http.put<ResponseI<SettingsInput>>(endpoint, value);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `nucleooh/v2/inputs/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
