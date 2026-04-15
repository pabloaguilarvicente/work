import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import {
    AffectedFace,
    AffectedFaceSolution,
} from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/notifications/affected-faces-solver/affected-faces-solver.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class AffectedFacesSolverService {
    constructor(private http: HttpClient) {}

    public get(params?: QueryParams): Observable<ResponseI<AffectedFace[]>> {
        const endpoint = `nucleooh/v2/custom/opportunities/faces/affected${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<AffectedFace[]>>(endpoint);
    }

    public create(solution: AffectedFaceSolution[]): Observable<ResponseI<AffectedFace[]>> {
        const endpoint = 'nucleooh/v2/custom/opportunities/faces/affected';
        return this.http.post<ResponseI<AffectedFace[]>>(endpoint, solution);
    }
}
