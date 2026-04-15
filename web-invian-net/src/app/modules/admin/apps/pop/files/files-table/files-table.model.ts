import { FileTypes } from '@invian/components/media-files/media-files.models';
import {
    IGroupedFile,
    INFORMATION_TYPES,
    Instruction,
    IUngroupedFile,
} from '@modules/admin/apps/pop/files/files.model';
import { FilesService } from '@modules/admin/apps/pop/files/files.service';
import { Art } from '@modules/admin/cms/arts/arts.model';
import { IUnit } from '@modules/admin/settings/inventory/units/unit.model';
import { QueryParams } from '@shared/models/query-params';
import { PaginatedResponse } from '@shared/models/response.models';
import { Observable } from 'rxjs';

export class FilesFactory {
    static make(type?: keyof typeof INFORMATION_TYPES): File {
        switch (type) {
            case INFORMATION_TYPES.grouped.key:
                return new GroupedFile();
            case INFORMATION_TYPES.ungrouped.key:
                return new UnGroupedFile();
            default:
                return new Object() as File;
        }
    }
}

export abstract class File {
    fields: string[] = [];
    searchFields: string[] = [];
    service!: FilesService;

    setFields(fields: string[]): this {
        this.fields = fields;
        return this;
    }

    setSearchFields(searchFields: string[]): this {
        this.searchFields = searchFields;
        return this;
    }

    setService(service: FilesService): this {
        this.service = service;
        return this;
    }

    getFields(): string[] {
        return this.fields;
    }

    getSearchFields(): string[] {
        return this.searchFields;
    }

    abstract formatData(data: unknown): ITableLicence;
    abstract getServiceObs(params: QueryParams): Observable<PaginatedResponse<unknown>>;
}

class GroupedFile extends File {
    constructor() {
        super();
        this.setFields([
            'id',
            'unit.id',
            'unit.name',
            'unit.description',
            'unit.type.id',
            'unit.type.name',
            'unit.address',
            'unit.coordinates',
            'unit.face.id',
            'unit.face.image_url',
            'unit.face.type.id',
            'unit.face.type.name',
            'unit.face.type_element',
            'unit.face.measure.id',
            'unit.face.measure.width',
            'unit.face.measure.height',
            'unit.face.measure.depth',
            'unit.face.measure.unit',
            'unit.face.setting',
            'unit.city.id',
            'unit.city.name',
            'files',
        ]);
        this.setSearchFields(['unit.name', 'unit.type.name', 'unit.address', 'unit.face.type.name', 'unit.city.name']);
    }
    public formatData(data: IGroupedFile): ITableLicence {
        const files: ITableFile = {};

        data.files.forEach((file) => {
            files[file.instruction.id] = {
                id: file.id,
                path: file.path,
                type: file.type,
                size: file.size,
                duration: file.duration,
                art: {
                    id: file.art.id,
                    name: file.art.name,
                    description: file.art.description,
                    media_id: file.art.media_id,
                    path: file.art.path,
                    type: file.art.type,
                    size: file.art.size,
                    duration: file.art.duration,
                },
                captured_at: file.captured_at,
                instruction: {
                    id: file.instruction.id,
                    name: file.instruction.name,
                },
            };
        });

        return {
            unique: data.id.toString(),
            id: data.id,
            unit: {
                id: data.unit.id,
                name: data.unit.name,
                description: data.unit.description,
                type: {
                    id: data.unit.type.id!,
                    name: data.unit.type.name!,
                },
                type_element: data.unit.type_element,
                address: data.unit.address,
                coordinates: data.unit.coordinates,
                face: {
                    id: data.unit.face.id,
                    image_url: data.unit.face.image_url!,
                    type_element: data.unit.face.type_element!,
                    measure: {
                        id: data.unit.face.measure!.id!,
                        width: data.unit.face.measure!.width!,
                        height: data.unit.face.measure!.height!,
                        unit: data.unit.face.measure!.unit!,
                    },
                    type: {
                        id: data.unit.face.type!.id!,
                        name: data.unit.face.type!.name!,
                    },
                    setting: data.unit.face.setting,
                },
                city: {
                    id: data.unit.city!.id!,
                    name: data.unit.city!.name!,
                },
            },
            files: files as ITableFile,
        };
    }

    public getServiceObs(params: QueryParams): Observable<PaginatedResponse<IGroupedFile[]>> {
        return this.service.custom(params);
    }
}

class UnGroupedFile extends File {
    constructor() {
        super();
        this.setFields([
            'id',
            'path',
            'art.id',
            'art.name',
            'art.media_id',
            'art.path',
            'art.type',
            'art.size',
            'art.duration',
            'instruction.id',
            'instruction.name',
            'captured.at',
            'licence.id',
            'licence.unit.id',
            'licence.unit.name',
            'licence.unit.description',
            'licence.unit.type_element',
            'licence.unit.type.id',
            'licence.unit.type.name',
            'licence.unit.address',
            'licence.unit.coordinates',
            'licence.unit.face.id',
            'licence.unit.face.image_url',
            'licence.unit.face.type.id',
            'licence.unit.face.type.name',
            'licence.unit.face.type_element',
            'licence.unit.face.measure.id',
            'licence.unit.face.measure.width',
            'licence.unit.face.measure.height',
            'licence.unit.face.measure.depth',
            'licence.unit.face.measure.unit',
            'licence.unit.face.setting',
            'licence.unit.city.id',
            'licence.unit.city.name',
            'licence.unit.measure.id',
            'licence.unit.measure.width',
            'licence.unit.measure.height',
            'licence.unit.measure.depth',
            'licence.unit.measure.unit',
        ]);
        this.setSearchFields([
            'licence.unit.name',
            'licence.unit.type.name',
            'licence.unit.address',
            'licence.unit.face.type.name',
            'licence.unit.city.name',
        ]);
    }

    public formatData(data: IUngroupedFile): ITableLicence {
        return {
            unique: `${data.licence.id}_${data.id}`,
            id: data.licence.id,
            unit: {
                id: data.licence.unit.id,
                name: data.licence.unit.name,
                description: data.licence.unit.description,
                type: {
                    id: data.licence.unit.type.id!,
                    name: data.licence.unit.type.name!,
                },
                type_element: data.licence.unit.type_element,
                address: data.licence.unit.address,
                coordinates: data.licence.unit.coordinates,
                face: {
                    id: data.licence.unit.face.id,
                    image_url: data.licence.unit.face.image_url!,
                    type_element: data.licence.unit.face.type_element!,
                    measure: {
                        id: data.licence.unit.face.measure!.id,
                        width: data.licence.unit.face.measure!.width,
                        height: data.licence.unit.face.measure!.height,
                        unit: data.licence.unit.face.measure!.unit,
                    },
                    type: {
                        id: data.licence.unit.face.type!.id,
                        name: data.licence.unit.face.type!.name,
                    },
                    setting: data.licence.unit.face.setting,
                },
                city: {
                    id: data.licence.unit.city!.id!,
                    name: data.licence.unit.city!.name!,
                },
            },
            files: {
                [data.instruction.id]: {
                    id: data.id,
                    path: data.path,
                    type: data.type,
                    size: data.size,
                    duration: data.duration,
                    art: {
                        id: data.art.id,
                        name: data.art.name,
                        description: data.art.description,
                        media_id: data.art.media_id,
                        path: data.art.path,
                        type: data.art.type,
                        size: data.art.size,
                        duration: data.art.duration,
                    },
                    captured_at: data.captured.at,
                    instruction: {
                        id: data.instruction.id,
                        name: data.instruction.name,
                    },
                },
            },
        };
    }

    public getServiceObs(params: QueryParams): Observable<PaginatedResponse<IUngroupedFile[]>> {
        return this.service.all(params);
    }
}

export interface ITableLicence {
    unique: string;
    id: number;
    unit: Partial<IUnit>;
    files: ITableFile;
    expanded?: boolean;
    selected?: boolean;
    all_selected?: boolean;
    selected_files?: ITableFileContent[];
}

export type ITableFile = Record<number, ITableFileContent>;

export interface ITableFileContent {
    id: number;
    path: string;
    type?: keyof typeof FileTypes;
    size?: number;
    duration?: number;
    art: Art;
    captured_at: string;
    instruction: Instruction;
}

export interface IDynamicTableColumn {
    key: number;
    value: string;
}

/**
 * Files History
 */
export interface IHistoryFile extends IUngroupedFile {
    selected?: boolean;
}

export type ITableSelectedLicences = Record<
    string,
    {
        unit: Partial<IUnit>;
        files: ITableFileContent[];
    }
>;
