import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import {
    AdvertiserGroup,
    AdvertiserGroupPayload,
} from '@modules/admin/cms/advertisers/advertisers/advertisers-details/advertisers/advertisers-groups.model';
import { ResponseI } from '@shared/models/response.models';
import { Observable, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class AdvertisersGroupsService {
    public update = {
        unassigned: new Subject<void>(),
        assigned: new Subject<void>(),
    };

    /**
     * Constructor
     */
    constructor(private http: HttpClient) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Services
    // -----------------------------------------------------------------------------------------------------

    create(data: AdvertiserGroupPayload): Observable<ResponseI<AdvertiserGroup[]>> {
        const endpoint = 'custom/advertisers/groups';
        return this.http.post<ResponseI<AdvertiserGroup[]>>(endpoint, data);
    }
}
