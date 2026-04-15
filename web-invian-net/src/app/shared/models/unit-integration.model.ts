import { Unit } from '@modules/admin/settings/inventory/units/unit.model';
import { Device } from '@shared/models/camera.model';
import { Integration, IntegrationConfiguration } from '@shared/services/integrations/integrations.model';

export interface UnitIntegration {
    id: number;
    configurations: IntegrationConfiguration;
    enabled: boolean;
    integration: Integration;
    device: Device;
    unit: Unit;
}

export interface UnitIntegrationRequest {
    units_devices_id: number;
    integrations_id: number;
}
