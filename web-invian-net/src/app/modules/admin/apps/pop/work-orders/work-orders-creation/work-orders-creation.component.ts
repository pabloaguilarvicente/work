/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { ArtsComponent } from '@modules/admin/apps/pop/work-orders/work-orders-creation/arts-tab/arts.component';
import { PopWOArtsService } from '@modules/admin/apps/pop/work-orders/work-orders-creation/arts-tab/arts.service';
import { CampaignsComponent } from '@modules/admin/apps/pop/work-orders/work-orders-creation/campaigns/campaigns.component';
import { DescriptionDialogComponent } from '@modules/admin/apps/pop/work-orders/work-orders-creation/description-dialog/description-dialog.component';
import { FacesComponent } from '@modules/admin/apps/pop/work-orders/work-orders-creation/faces-tab/faces.component';
import { PopWOFacesService } from '@modules/admin/apps/pop/work-orders/work-orders-creation/faces-tab/faces.service';
import { InstructionsComponent } from '@modules/admin/apps/pop/work-orders/work-orders-creation/instructions/instructions.component';
import { PopWOInstructionsService } from '@modules/admin/apps/pop/work-orders/work-orders-creation/instructions/instructions.service';
import {
    PopWORequest,
    PopWORequestInstruction,
    PopWORequestType,
    PopWORoutesSelected,
    PopWOStartType,
    groupingTypeRequest,
} from '@modules/admin/apps/pop/work-orders/work-orders-creation/work-orders-creation.model';
import { PopWOCreationService } from '@modules/admin/apps/pop/work-orders/work-orders-creation/work-orders-creation.service';
import { FaceGroupingType } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { BaseInstruction } from '@modules/admin/settings/general/templates/instructions.models';
import { TranslateModule } from '@ngx-translate/core';
import { removeNulls } from '@shared/functions/remove-nulls';
import { BasicSelector } from '@shared/models/simple.model';
import { cloneDeep, isArray, isNil, isNumber } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'app-work-orders-creation',
    templateUrl: 'work-orders-creation.component.html',
    imports: [
        ReactiveFormsModule,
        MatButtonModule,
        MatTabsModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        TranslateModule,
        InvianCallbackPipe,
        InvianHeaderDetailsComponent,
        InstructionsComponent,
        CampaignsComponent,
        ArtsComponent,
        FacesComponent,
    ],
})
export class PopWorkOrdersCreationComponent implements OnInit, OnDestroy {
    private onDestroy = new Subject<void>();
    private groupType = FaceGroupingType.FACE;

    public workOrderValues: any | null = null;
    public faces: number[] | any | null = null;
    public arts: number[] = [];
    public selectedInstructions: Map<string, boolean> = new Map<string, boolean>();
    public selectedInstructionsCount = 0;
    public selectedIndex = 0;
    public loading = false;

    public formGroup!: FormGroup;
    public selectedCampaign?: Campaign;
    public values: number[] | any | null = null;
    public selectedArts: number[] | null = null;

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private invianMessages: InvianMessagesService,
        private popWOFacesService: PopWOFacesService,
        private popWOArtsService: PopWOArtsService,
        private popWOInstructionsService: PopWOInstructionsService,
        private popWOCreationService: PopWOCreationService,
        private matDialog: MatDialog
    ) {
        this.getSelectedGroupType();
        this.getWorkOrderValues();
        this.getSelectedFaces();
        this.getSelectedInstructions();
        this.getSelectedArts();
    }

    ngOnInit() {
        this.initForm();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getSelectedGroupType(): void {
        this.popWOCreationService.selectedGroupType$.pipe(takeUntil(this.onDestroy)).subscribe((value) => {
            this.groupType = value;
        });
    }

    private getWorkOrderValues(): void {
        this.popWOCreationService.workOrderValues$.pipe(takeUntil(this.onDestroy)).subscribe((values) => {
            this.workOrderValues = values;
        });
    }

    private getSelectedFaces(): void {
        this.popWOFacesService.faces$.pipe(takeUntil(this.onDestroy)).subscribe((values) => {
            this.faces = values;
        });
    }

    private getSelectedArts(): void {
        this.popWOArtsService.arts$.pipe(takeUntil(this.onDestroy)).subscribe((values) => {
            this.arts = values;
        });
    }

    private getSelectedInstructions(): void {
        this.popWOInstructionsService.selectedInstructions$.pipe(takeUntil(this.onDestroy)).subscribe((values) => {
            this.selectedInstructions = cloneDeep(values);
        });

        this.popWOInstructionsService.selectedTemplateInstructions$
            .pipe(takeUntil(this.onDestroy))
            .subscribe((values) => {
                this.selectedInstructionsCount = values.size;

                const instructionsMap = new Map<string, boolean>();
                values.forEach((value) => {
                    value.instructions.forEach((instruction: BaseInstruction) => {
                        instructionsMap.set(String(instruction.id), false);
                    });
                });

                this.selectedInstructions = instructionsMap;
            });
    }

    private workOrdersCreation(params: PopWORequest): void {
        this.popWOCreationService.create(params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.router.navigate(['/apps/pop/work-orders']);
            },
            error: () => {
                this.loading = false;
                this.popWOCreationService.loading = false;
            },
        });
    }

    private initForm() {
        this.formGroup = new FormGroup({
            campaigns_id: new FormControl<number | null>(null, Validators.required),
            type: new FormControl<PopWORequestType>(PopWORequestType.SIMPLE),
            generated_at: new FormControl<string>(
                `${Dates.format(new Date(), DateFormat.DATETIME_01)}${Dates.getTimeZone()}`
            ),
            start_type: new FormControl<PopWOStartType>(PopWOStartType.first_publication),
            start_date: new FormControl<string | null>(null),
        });

        this.formGroup.valueChanges.subscribe((value) => {
            this.popWOCreationService.workOrderValues = removeNulls(value);
        });
    }

    // --------------------------------------------------------------------------------------------
    // @ Public methods
    // --------------------------------------------------------------------------------------------

    public getFacesCount(faces: any): number {
        if (!faces) return 0;

        if (isArray(faces)) {
            return faces.length;
        }

        let count = 0;

        Object.values(faces).forEach((value: any) => {
            if (isNumber(value)) {
                count += value;
            }

            count += value.length;
        });

        return count;
    }

    public getInstructionsCount(instructions: Map<string, boolean>, selectedCount = 0): number {
        if (!instructions) return 0;

        if (selectedCount > 0) {
            return selectedCount;
        }

        return instructions.size;
    }

    public nextTab(): void {
        const maxIndex = 3;
        if (this.selectedIndex < maxIndex) {
            this.selectedIndex++;
        }
    }

    public backTab(): void {
        if (this.selectedIndex > 0) {
            this.selectedIndex--;
        }
    }

    public submit(): void {
        const dialogRef = this.matDialog.open(DescriptionDialogComponent, {
            width: '100%',
            maxWidth: '500px',
            autoFocus: false,
        });

        dialogRef.afterClosed().subscribe((description: string | null) => {
            if (isNil(description)) {
                return;
            }

            this.loading = true;
            this.popWOCreationService.loading = true;

            const params = cloneDeep(this.workOrderValues);
            const values = cloneDeep(this.faces);

            if (description) {
                params.description = description;
            }

            if (this.arts.length > 0) {
                params.arts = this.arts;
            }

            if (params.start_date) {
                params.start_date = Dates.format(params.start_date, DateFormat.DATE_01);
            }

            const instructions: PopWORequestInstruction[] = [];

            for (const [key, value] of this.selectedInstructions) {
                instructions.push({
                    id: parseInt(key),
                    is_required: value,
                });
            }

            params.instructions = instructions;

            switch (this.groupType) {
                case FaceGroupingType.FACE:
                    params.campaigns_faces = values;
                    this.workOrdersCreation(params);
                    break;

                case FaceGroupingType.ROUTE:
                    params.routes = [];
                    Object.keys(values).forEach((key) => {
                        if (values[key].length === 0) return;
                        params.routes.push({
                            id: parseInt(key),
                            length: values[key].length,
                            sort: values[key].sort,
                        });
                    });
                    this.workOrdersCreation(params);
                    break;

                case FaceGroupingType.TAG:
                    Object.keys(values).forEach((key) => {
                        if (values[key] === 0) return;
                        params.tags_id = parseInt(key);
                        params.length = values[key];
                    });
                    this.workOrdersCreation(params);
                    break;

                default:
                    params[groupingTypeRequest[this.groupType]] = [];
                    Object.keys(values).forEach((key) => {
                        if (values[key] === 0) return;
                        params[groupingTypeRequest[this.groupType]].push({
                            id: this.groupType === FaceGroupingType.ELEMENT_TYPE ? key : parseInt(key),
                            length: values[key],
                        });
                    });
                    this.workOrdersCreation(params);
                    break;
            }
        });
    }

    public campaignSelectionChange(value: Campaign): void {
        this.selectedCampaign = value;
        this.values = null;
        this.popWOFacesService.faces = this.values;
        this.popWOArtsService.arts = [];
    }

    public onGroupingTypeChange(item: BasicSelector<FaceGroupingType>): void {
        this.values = null;
        this.popWOFacesService.faces = this.values;

        switch (item.value) {
            case FaceGroupingType.FACE:
                this.formGroup.controls['type'].setValue(PopWORequestType.SIMPLE);
                break;
            case FaceGroupingType.ROUTE:
                this.formGroup.controls['type'].setValue(PopWORequestType.ORDERED);
                break;
            default:
                this.formGroup.controls['type'].setValue(PopWORequestType.GROUPED);
                break;
        }
    }

    public onFacesSelected(data: number[]): void {
        this.values = data;
        this.popWOFacesService.faces = this.values;
    }

    public onTagsSelected(data: Record<string, PopWORoutesSelected>): void {
        this.values = data;
        this.popWOFacesService.faces = this.values;
    }

    public onGroupedSelected(data: Record<string, number>): void {
        this.values = data;
        this.popWOFacesService.faces = this.values;
    }

    public onRoutesSelected(data: Record<string, PopWORoutesSelected>): void {
        this.values = data;
        this.popWOFacesService.faces = this.values;
    }

    public onArtsSelected(data: number[]): void {
        this.selectedArts = data;
        this.popWOArtsService.arts = this.selectedArts;
    }
}
