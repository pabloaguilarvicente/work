import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { QueryParams } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';
import {
    SettingFormFlow,
    SettingsForm,
    SettingsFormFlowCreate,
    SettingsFormInput,
    SettingsFormInputCreate,
} from './settings-forms.model';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';

@Injectable({
    providedIn: 'root',
})
export class SettingsFormsService {
    constructor(private http: HttpClient) {}

    get(id: number): Observable<ResponseI<SettingsForm>> {
        const endpoint = `nucleooh/v2/forms/${id}`;
        return this.http.get<ResponseI<SettingsForm>>(endpoint);
    }
    getAll(params?: QueryParams): Observable<ResponseI<SettingsForm[]>> {
        const endpoint = `nucleooh/v2/forms${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<SettingsForm[]>>(endpoint);
    }

    create(value: Partial<SettingsForm>): Observable<ResponseI<SettingsForm>> {
        const endpoint = 'nucleooh/v2/forms';
        return this.http.post<ResponseI<SettingsForm>>(endpoint, value);
    }

    update(id: number, value: Partial<SettingsForm>): Observable<ResponseI<SettingsForm>> {
        const endpoint = `nucleooh/v2/forms/${id}`;
        return this.http.put<ResponseI<SettingsForm>>(endpoint, value);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `nucleooh/v2/forms/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    getFormInput(params?: QueryParams): Observable<PaginatedResponse<SettingsFormInput[]>> {
        const endpoint = `nucleooh/v2/forms/inputs${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<SettingsFormInput[]>>(endpoint);
    }

    createFormInput(value: SettingsFormInputCreate): Observable<ResponseI<SettingsFormInput>> {
        const endpoint = 'nucleooh/v2/forms/inputs';
        return this.http.post<ResponseI<SettingsFormInput>>(endpoint, value);
    }

    updateFormInput(id: number, value: Partial<SettingsFormInputCreate>): Observable<ResponseI<SettingsFormInput>> {
        const endpoint = `nucleooh/v2/forms/inputs/${id}`;
        return this.http.put<ResponseI<SettingsFormInput>>(endpoint, value);
    }

    deleteFormInput(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `nucleooh/v2/forms/inputs/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    getFormFlows(params?: QueryParams): Observable<PaginatedResponse<SettingFormFlow[]>> {
        const endpoint = `nucleooh/v2/flows/forms${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<SettingFormFlow[]>>(endpoint);
    }

    createFormFlow(value: SettingsFormFlowCreate): Observable<ResponseI<boolean>> {
        const endpoint = `nucleooh/v2/flows/forms`;
        return this.http.post<ResponseI<boolean>>(endpoint, value);
    }

    deleteFormFlow(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `nucleooh/v2/flows/forms/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
