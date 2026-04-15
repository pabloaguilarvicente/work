import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { NucleoohSettings } from '@modules/admin/apps/nucleooh_v2/settings/general/general/general.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class GeneralService {
    /**
     * Constructor
     */
    constructor(private http: HttpClient) {}

    get(params?: QueryParams): Observable<ResponseI<NucleoohSettings[] | null>> {
        const endpoint = `nucleooh/v2${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<NucleoohSettings[] | null>>(endpoint);
    }

    update(id: number, data: Partial<NucleoohSettings>): Observable<ResponseI<NucleoohSettings>> {
        const endpoint = `nucleooh/v2/${id}`;
        return this.http.put<ResponseI<NucleoohSettings>>(endpoint, data);
    }
}
