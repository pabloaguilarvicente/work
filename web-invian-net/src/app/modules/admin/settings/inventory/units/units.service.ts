import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { UnitDevice } from '@modules/admin/settings/inventory/units/dialogs/unit-device-dialog/units-devices.model';
import { Unit, UnitRequest } from '@modules/admin/settings/inventory/units/unit.model';
import { QueryParams } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { UnitIntegration, UnitIntegrationRequest } from '@shared/models/unit-integration.model';
import { IntegrationConfiguration } from '@shared/services/integrations/integrations.model';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class UnitsService {
    private selectedUnit = new BehaviorSubject<Unit | null>(null);
    private _unitDevice = new BehaviorSubject<UnitDevice | null>(null);

    /**
     * Constructor
     */
    constructor(private http: HttpClient) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Accessors
    // -----------------------------------------------------------------------------------------------------

    getSelectedUnit(): Observable<Unit | null> {
        return this.selectedUnit.asObservable();
    }

    setSelectedUnit(data: Unit): void {
        this.selectedUnit.next(data);
    }

    get unitDevice(): Observable<UnitDevice | null> {
        return this._unitDevice.asObservable();
    }

    set unitDevice(data: UnitDevice | null) {
        this._unitDevice.next(data);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Services
    // -----------------------------------------------------------------------------------------------------

    getUnits(params?: QueryParams): Observable<PaginatedResponse<Unit[]>> {
        const endpoint = `units${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<Unit[]>>(endpoint);
    }

    getUnit(id: number, params?: QueryParams): Observable<ResponseI<Unit>> {
        const endpoint = `units/${id}${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<Unit>>(endpoint);
    }

    addUnit(data: UnitRequest): Observable<ResponseI<Unit>> {
        const endpoint = 'units';
        return this.http.post<ResponseI<Unit>>(endpoint, data);
    }

    updateUnit(data: Partial<UnitRequest>, id: number): Observable<ResponseI<Unit>> {
        const endpoint = `units/${id}`;
        return this.http.put<ResponseI<Unit>>(endpoint, data);
    }

    deleteUnit(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `units/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    getIntegrationsDevices(params?: QueryParams): Observable<ResponseI<UnitIntegration[]>> {
        const endpoint = `integrations/devices${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<UnitIntegration[]>>(endpoint);
    }

    addIntegrationsDevices(data: UnitIntegrationRequest): Observable<ResponseI<UnitIntegration>> {
        const endpoint = 'integrations/devices';
        return this.http.post<ResponseI<UnitIntegration>>(endpoint, data);
    }

    updateIntegrationsDevices(
        deviceIntegration: number,
        data?: { configurations: IntegrationConfiguration }
    ): Observable<ResponseI<UnitIntegration>> {
        const endpoint = `integrations/devices/${deviceIntegration}`;
        return this.http.put<ResponseI<UnitIntegration>>(endpoint, data);
    }

    deleteIntegrationsDevices(integration: number): Observable<ResponseI<boolean>> {
        const endpoint = `integrations/devices/${integration}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
