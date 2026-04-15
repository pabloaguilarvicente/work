import { NgClass } from '@angular/common';
import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ActivatedRoute, Router } from '@angular/router';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Layout, LayoutRequest } from '@modules/admin/apps/smart_player/settings/layouts/layouts.model';
import { LayoutsService } from '@modules/admin/apps/smart_player/settings/layouts/layouts.service';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { CancelationService } from '@shared/services/cancelation.service';

@Component({
    selector: 'app-layouts-details',
    templateUrl: './layouts-details.component.html',
    imports: [
        NgClass,
        MatButtonModule,
        MatProgressSpinnerModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        InvianFormSelectFieldComponent,
    ],
})
export class LayoutsDetailsComponent {
    public formGroup!: FormGroup;
    public id?: number;
    public loading = false;
    public name = '';

    public artsSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: (row) => row.name + (row.media_id ? ` (${row.media_id})` : ''),
            captions: (row) => {
                let caption = '';
                if (row?.advertiser?.name) caption += row.advertiser.name;
                if (row?.advertiser?.name && row?.campaign?.name) caption += ' - ';
                if (row?.campaign?.name) caption += row.campaign.name;
                return caption;
            },
            settings: {
                image: { value: 'path' },
            },
        },
        serviceParams: {
            route: 'arts',
            params: {
                sort: { created_at: SortDirection.DESC },
                fields: ['id', 'media_id', 'name', 'path', 'advertiser.name', 'campaign.name'],
                contains: { fields: ['media_id', 'name'] },
                types: ['html'],
            },
        },
        dataSource: [],
    };

    /**
     * Contructor
     */
    constructor(
        private router: Router,
        private activateRoute: ActivatedRoute,
        private cancelationService: CancelationService,
        private layoutsService: LayoutsService,
        private invianMessages: InvianMessagesService
    ) {
        this.initForm();

        this.activateRoute.params.subscribe((params) => {
            if (params['id']) {
                this.id = parseInt(params['id']);
                this.getLayout();
            }
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private initForm(): void {
        this.formGroup = new FormGroup({
            arts_id: new FormControl<number | null>(null, Validators.required),
            size: new FormControl<number | null>(null, [Validators.min(0), Validators.required]),
            align: new FormControl<string | null>(null, Validators.required),
        });
    }

    private getLayout(): void {
        if (!this.id) return;
        this.loading = true;
        this.formGroup.disable();
        this.layoutsService.find(this.id).subscribe({
            next: (response) => {
                this.setLayout(response.data);
                this.formGroup.enable();
                this.loading = false;
            },
            error: () => {
                this.formGroup.enable();
                this.loading = false;
            },
        });
    }

    private setLayout(data: Layout): void {
        this.name = data.art.name;

        this.formGroup.patchValue({
            arts_id: data.art.id,
            size: data.size,
            align: data.align,
        });

        if (data.art) {
            this.artsSelectorConfig.dataSource = [data.art];
        }
    }

    private updateLayout(data: LayoutRequest): void {
        if (!this.id) return;
        this.layoutsService.update(this.id, data).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.loading = false;
                this.formGroup.markAsPristine();
                this.formGroup.enable();
            },
            error: () => {
                this.loading = false;
                this.formGroup.enable();
            },
        });
    }

    private createLayout(data: LayoutRequest): void {
        this.layoutsService.create(data).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.router.navigate(['/apps/smart_player/settings/layouts']);
            },
            error: () => {
                this.loading = false;
                this.formGroup.enable();
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public alignSelected(value: string): void {
        this.formGroup.get('align')?.setValue(value);
        this.formGroup.get('align')?.markAsDirty();
    }

    public cancel(): void {
        this.cancelationService
            .onCancel(Boolean(this.id), this.formGroup.dirty, '/apps/smart_player/settings/layouts', () => {
                this.getLayout();
            })
            .subscribe((result: boolean) => {
                if (result) this.formGroup.markAsPristine();
            });
    }

    public save(): void {
        if (this.loading || this.formGroup.invalid || !this.formGroup.dirty) {
            return;
        }

        this.loading = true;
        this.formGroup.disable();

        const formValue = this.formGroup.value;

        if (this.id) {
            this.updateLayout(formValue);
        } else {
            this.createLayout(formValue);
        }
    }
}
