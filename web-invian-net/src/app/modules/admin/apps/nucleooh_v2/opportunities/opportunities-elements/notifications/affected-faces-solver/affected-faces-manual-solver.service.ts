/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { AffectedFaceManualSolution } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/notifications/affected-faces-solver/affected-faces-solver.model';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class AffectedFacesManualSolverService {
    constructor(private http: HttpClient) {}

    public create(solution: AffectedFaceManualSolution[]): Observable<ResponseI<any[]>> {
        const endpoint = 'nucleooh/v2/opportunities/faces/replace';
        return this.http.post<ResponseI<any[]>>(endpoint, solution);
    }
}
