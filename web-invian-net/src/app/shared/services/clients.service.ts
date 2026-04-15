import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { Client, Service } from '@modules/pages/organization/organization.models';
import { ClientSettings } from '@shared/models/client-settings.models';
import { NucleoohClients } from '@shared/models/nucleooh-profile.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { ProfileService } from '@shared/services/profile.service';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class ClientsService {
    /**
     * constructor
     */
    constructor(
        private http: HttpClient,
        private profileService: ProfileService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Accessors
    // -----------------------------------------------------------------------------------------------------

    get services(): Service[] {
        return this.profileService.profile.client?.services || [];
    }

    get settings(): ClientSettings | null {
        return this.profileService.profile.client?.settings || null;
    }

    getClientId(): number {
        return this.profileService.profile.client!.id;
    }

    getNucleoohClients(): NucleoohClients {
        const clients = this.profileService.profile.clients;

        const result: NucleoohClients = {
            requests: [],
            campaigns: [],
            mercadooh: [],
            opportunities: [],
        };

        clients?.forEach((item) => {
            if (item.options.advertiser_contact.navigations.requests) {
                result.requests.push(item);
            }

            if (item.options.advertiser_contact.navigations.campaigns) {
                result.campaigns.push(item);
            }

            if (item.options.advertiser_contact.navigations.mercadooh) {
                result.mercadooh.push(item);
            }

            if (item.options.advertiser_contact.navigations.opportunities) {
                result.opportunities.push(item);
            }
        });

        return result;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Services
    // -----------------------------------------------------------------------------------------------------

    getClient(id: number): Observable<ResponseI<Client>> {
        const endpoint = `clients/${id}`;
        return this.http.get<ResponseI<Client>>(endpoint);
    }

    updateClient(id: number, data: Client): Observable<ResponseI<Client>> {
        const endpoint = `clients/${id}`;
        return this.http.put<ResponseI<Client>>(endpoint, data);
    }

    getClientSettings(params?: QueryParams): Observable<ResponseI<ClientSettings[]>> {
        const endpoint = `clients/${this.getClientId()}/settings${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<ClientSettings[]>>(endpoint);
    }

    updateClientSettings(id: number, data: Partial<ClientSettings>): Observable<ResponseI<ClientSettings>> {
        const endpoint = `clients/${this.getClientId()}/settings/${id}`;
        return this.http.put<ResponseI<ClientSettings>>(endpoint, data);
    }
}
