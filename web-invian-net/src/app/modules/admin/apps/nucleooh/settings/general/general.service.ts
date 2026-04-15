import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { NucleoohSettings } from '@modules/admin/apps/nucleooh/settings/general/general.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class GeneralSettingsNucleoohService {
    constructor(private http: HttpClient) {}

    getSettings(params?: QueryParams): Observable<ResponseI<NucleoohSettings[]>> {
        const endpoint = `nucleooh${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<NucleoohSettings[]>>(endpoint);
    }

    updateSetting(id: number, data: NucleoohSettings): Observable<ResponseI> {
        const endpoint = `nucleooh/${id}`;
        return this.http.put<ResponseI>(endpoint, data);
    }
}
