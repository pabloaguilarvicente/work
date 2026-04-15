import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import {
    AffectedFacesPayload,
    AffectedFacesSolver,
} from '@modules/admin/cms/campaigns/campaigns-elements/notifications/affected-faces-solver/affected-faces-solver.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class AffectedFacesSolverService {
    constructor(private http: HttpClient) {}

    get(params?: QueryParams): Observable<ResponseI<AffectedFacesSolver[]>> {
        const endpoint = `custom/campaigns/units/faces/affected${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<AffectedFacesSolver[]>>(endpoint);
    }

    create(data: AffectedFacesPayload[]): Observable<ResponseI<AffectedFacesSolver[]>> {
        const endpoint = 'custom/campaigns/units/faces/affected';
        return this.http.post<ResponseI<AffectedFacesSolver[]>>(endpoint, data);
    }
}
