import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { MaterialsGroupPayload } from '@modules/admin/settings/general/costs/costs-elements/materials/materials-group.model';
import { Material } from '@modules/admin/settings/general/materials/materials.model';
import { QueryParams, Timestamps } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class MaterialsGroupService {
    private http = inject(HttpClient);

    public update = {
        unassigned: new Subject<void>(),
        assigned: new Subject<void>(),
    };

    // -----------------------------------------------------------------------------------------------------
    // @ Services
    // -----------------------------------------------------------------------------------------------------

    getAll(params?: QueryParams): Observable<ResponseI<(Material & Timestamps)[]>> {
        const endpoint = `/materials${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<(Material & Timestamps)[]>>(endpoint);
    }

    get(id: number): Observable<ResponseI<Material & Timestamps>> {
        const endpoint = `materials/${id}`;
        return this.http.get<ResponseI<Material & Timestamps>>(endpoint);
    }

    create(data: MaterialsGroupPayload): Observable<ResponseI> {
        const endpoint = 'costs/materials';
        return this.http.post<ResponseI>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `costs/materials/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
