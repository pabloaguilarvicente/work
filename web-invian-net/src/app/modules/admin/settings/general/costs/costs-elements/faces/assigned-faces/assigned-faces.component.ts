import { Component, EventEmitter, Input, OnDestroy, OnInit, Output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatStepperModule } from '@angular/material/stepper';
import { Router } from '@angular/router';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns } from '@invian/components/table/table.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { FacesService } from '@modules/admin/settings/general/costs/costs-elements/faces/faces.service';
import { CostsService } from '@modules/admin/settings/general/costs/costs.service';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'costs-assigned-faces',
    templateUrl: './assigned-faces.component.html',
    imports: [MatButtonModule, MatStepperModule, TranslateModule, InvianSearchOptionComponent, InvianTableComponent],
})
export class AssignedFacesComponent implements OnInit, OnDestroy {
    @Input() search!: string;
    @Input() isEditionMode = false;

    @Output() resultsLength = new EventEmitter<number>();

    private id?: number;
    private onDestroy = new Subject<void>();

    public loading = false;

    public columns: Columns[] = [
        {
            header: { key: 'unit_face.unit.name', label: 'unit.label' },
            cell: 'unit_face.unit.name',
            type: 'text',
            sortable: true,
            hide: { label: 'unit.label', visible: true },
        },
        {
            header: { key: 'unit_face.type_face.name', label: 'face_type.label' },
            cell: 'unit_face.type_face.name',
            type: 'text',
            sortable: true,
            hide: { label: 'face_type.label', visible: true },
        },
        {
            header: { key: 'unit_face.type_unit.name', label: 'unit_type.label' },
            cell: 'unit_face.type_unit.name',
            type: 'text',
            sortable: true,
            hide: { label: 'unit_type.label', visible: true },
        },
        {
            header: { key: 'unit_face.type_element', label: 'element_type.label' },
            cell: 'unit_face.type_element',
            type: 'template',
            sortable: true,
            hide: { label: 'element_type.label', visible: true },
        },
        {
            header: { key: 'unit_face.type_measure', label: 'dimension.label' },
            cell: 'unit_face.type_measure',
            type: 'template',
            sortable: true,
            hide: { label: 'dimension.label', visible: true },
        },
        {
            header: { key: 'unit_face.city.name', label: 'city.label' },
            cell: 'unit_face.city.name',
            type: 'text',
            sortable: true,
            hide: { label: 'city.label', visible: true },
        },
        {
            header: { key: 'delete', label: '' },
            cell: 'id',
            type: 'delete_option',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    public serviceParams: ServiceParams = {
        route: 'units/faces/costs',
        params: {
            fields: [
                'id',
                'unit_face.id',
                'unit_face.type_element',
                'unit_face.type_face.name',
                'unit_face.type_face.id',
                'unit_face.city',
                'unit_face.unit',
                'unit_face.type_unit.name',
                'unit_face.type_unit.id',
                'unit_face.type_measure',
            ],
            contains: { fields: ['unit_face.unit.name'] },
        },
    };

    /**
     * Constructor
     */
    constructor(
        private facesGroupServices: FacesService,
        private costsService: CostsService,
        private invianMessages: InvianMessagesService,
        private router: Router
    ) {
        this.costsService.costsValue$.pipe(takeUntil(this.onDestroy)).subscribe((costs) => {
            this.id = costs?.id;
            this.serviceParams = cloneDeep(set(this.serviceParams, 'params.costs', this.id));
            this.loading = false;
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit() {
        this.facesGroupServices.update.assigned.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            this.serviceParams = cloneDeep(this.serviceParams);
        });
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.contains.text', value));
    }

    public onDeleteRow(id: number): void {
        this.facesGroupServices.delete(id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.facesGroupServices.update.unassigned.next();
                this.serviceParams = cloneDeep(this.serviceParams);
            },
            error: () => {
                this.serviceParams = cloneDeep(this.serviceParams);
            },
        });
    }

    public navigateBack() {
        this.router.navigate(['/settings/general/costs']);
    }
}
