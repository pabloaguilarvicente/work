import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { FaceDevice } from '@modules/admin/settings/inventory/units/dialogs/unit-device-dialog/units-devices-faces.model';
import { UnitDevice } from '@modules/admin/settings/inventory/units/dialogs/unit-device-dialog/units-devices.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { UnitDeviceDisplay } from '@shared/models/unit-device-display.model';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class UnitsDevicesService {
    /**
     * Constructor
     */
    constructor(private http: HttpClient) {}

    getAll(params?: QueryParams): Observable<ResponseI<UnitDevice[]>> {
        const endpoint = `units/devices${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<UnitDevice[]>>(endpoint);
    }

    update<M>(id: number, data: M): Observable<ResponseI<UnitDevice>> {
        const endpoint = `units/devices/${id}`;
        return this.http.put<ResponseI<UnitDevice>>(endpoint, data);
    }

    getUnitDevicesFaces(params?: QueryParams): Observable<ResponseI<Partial<FaceDevice>[]>> {
        const endpoint = `units/devices/faces${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<Partial<FaceDevice>[]>>(endpoint);
    }

    getUnitsDevicesDisplay(params?: QueryParams): Observable<ResponseI<UnitDeviceDisplay[]>> {
        const endpoint = `units/devices/displays${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<UnitDeviceDisplay[]>>(endpoint);
    }
}
