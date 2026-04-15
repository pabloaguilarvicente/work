import { Face } from '@modules/admin/settings/inventory/faces/face.model';
import { Unit } from '@modules/admin/settings/inventory/units/unit.model';
import { Camera } from '@shared/models/camera.model';

export interface FaceDialogData {
    face?: Face;
    unit?: Unit;

    camera?: Camera;
    cameraFaceId?: number;

    typeFacesAlreadyUsed: TypeFacesAlreadyUsed[];
    alreadyFetchCamera?: boolean;
}

interface TypeFacesAlreadyUsed {
    id: number;
}
