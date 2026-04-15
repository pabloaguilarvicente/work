import { LowerCasePipe } from '@angular/common';
import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { CameraDialogComponent } from '@modules/admin/settings/inventory/units/unit-elements/cameras/camera-dialog/camera-dialog.component';
import { FullFilled } from '@modules/admin/settings/inventory/units/unit.model';
import { TranslateModule } from '@ngx-translate/core';
import { UnitCamera } from '@shared/models/camera.model';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { CamerasService } from '@shared/services/cameras.service';
import { cloneDeep, set } from 'lodash-es';

@Component({
    selector: 'unit-cameras',
    templateUrl: './cameras.component.html',
    imports: [LowerCasePipe, MatButtonModule, MatIconModule, TranslateModule, InvianTableComponent, InvianNumbersPipe],
})
export class CamerasComponent implements OnInit {
    public resultsLength = 0;
    public sort: Sort = { active: 'id', direction: SortDirection.DESC };

    public columns: Columns[] = [
        {
            header: { key: 'camera.brand.name', label: 'brand.label' },
            cell: 'camera.brand.name',
            type: 'text',
            sortable: true,
            hide: { label: 'brand.label', visible: true },
        },
        {
            header: { key: 'camera.model', label: 'model.label' },
            cell: 'camera.model',
            type: 'text',
            sortable: true,
            hide: { label: 'model.label', visible: true },
        },
        {
            header: { key: 'ip', label: 'ip.label' },
            cell: 'ip',
            type: 'text',
            sortable: true,
            hide: { label: 'ip.label', visible: true },
        },
        {
            header: { key: 'type', label: 'type.label' },
            cell: 'type',
            type: 'text',
            sortable: true,
            hide: { label: 'type.label', visible: true },
        },
        {
            header: { key: 'resolution', label: 'resolution.label' },
            cell: 'resolution',
            type: 'template',
            sortable: false,
            hide: { label: 'resolution.label', visible: true },
        },
        {
            header: { key: 'delete_option', label: '' },
            cell: 'id',
            type: 'delete_option',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    public serviceParams: ServiceParams = {
        route: 'cameras/devices',
        params: {
            fields: ['id', 'camera.brand', 'camera.model', 'ip', 'type', 'resolution'],
            paginate: false,
        },
    };

    @Input() mode: 'create' | 'update' = 'create';
    @Input() unitId: number | null = null;

    @Output() goBack = new EventEmitter<boolean>();
    @Output() isFullfilled = new EventEmitter<FullFilled>();
    @Output() loadData = new EventEmitter<number>();

    /**
     * Constructor
     */
    constructor(
        private matDialog: MatDialog,
        private camerasService: CamerasService
    ) {}

    ngOnInit(): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.units[0]', this.unitId));
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Open a dialog to add a new camera
     */
    public addCamera(): void {
        this.matDialog
            .open(CameraDialogComponent, {
                width: '95%',
                maxWidth: '600px',
                maxHeight: '90vh',
                disableClose: true,
                autoFocus: false,
            })
            .afterClosed()
            .subscribe({
                next: (response) => {
                    if (!response || response.error) {
                        return;
                    }
                    this.serviceParams = cloneDeep(this.serviceParams);
                },
            });
    }

    /**
     * Open a dialog to confirm the delete action
     * @param id : number - id of the selected row
     */
    public deleteUnit(id: number): void {
        this.camerasService.deleteDeviceCamera(id).subscribe({
            next: () => {
                this.serviceParams = cloneDeep(this.serviceParams);
            },
        });
    }

    /**
     * Handle the sort event
     * @param value : Sort - sort value
     */
    public getSort(value: Sort): void {
        this.sort = value;
    }

    /**
     * Handle the cancel or go back event
     */
    public onCancelOrGoBack(): void {
        this.goBack.emit(this.mode === 'create');
    }

    /**
     * Handle the save or go forward event
     */
    public onSaveOrGoForward(): void {
        this.isFullfilled.emit();
    }

    /**
     * Handle the select row event and open a dialog to edit the selected row
     * @param id : number - id of the selected row
     */
    public onSelectRow(data: UnitCamera): void {
        this.matDialog
            .open(CameraDialogComponent, {
                width: '95%',
                maxWidth: '600px',
                maxHeight: '90vh',
                disableClose: true,
                autoFocus: false,
                data: { id: data.id },
            })
            .afterClosed()
            .subscribe((response) => {
                if (!response || response.error) {
                    return;
                }
                this.serviceParams = cloneDeep(this.serviceParams);
            });
    }
}
