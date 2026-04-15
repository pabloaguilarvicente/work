import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ActivatedRoute, Router } from '@angular/router';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { GeneralSettingsPopService } from '@modules/admin/apps/pop/settings/general/general.service';
import { TranslateModule } from '@ngx-translate/core';
import { SimpleModel } from '@shared/models/simple.model';

@Component({
    selector: 'app-details',
    templateUrl: 'details.component.html',
    imports: [
        ReactiveFormsModule,
        MatInputModule,
        MatButtonModule,
        MatFormFieldModule,
        MatProgressSpinnerModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
    ],
})
export class ItemsDetailsComponent implements OnInit {
    id?: number;
    public formGroup!: FormGroup;
    isLoading = false;

    actualData?: SimpleModel;
    constructor(
        private router: Router,
        private activateRoute: ActivatedRoute,
        private invianMessages: InvianMessagesService,
        private generalSettingsService: GeneralSettingsPopService,
        private invianConfirmation: InvianConfirmationService
    ) {
        this.activateRoute.params.subscribe((params) => {
            if (params['id']) {
                this.id = parseInt(params['id']);
            }
        });
    }

    ngOnInit(): void {
        this.formGroup = new FormGroup({
            name: new FormControl<string>('', [
                Validators.required,
                Validators.minLength(3),
                Validators.maxLength(150),
            ]),
            description: new FormControl<string>('', [Validators.minLength(3), Validators.maxLength(250)]),
        });
        if (this.id) this.getItemData(this.id);
    }

    saveItem(): void {
        if (this.isLoading || this.formGroup.invalid || !this.formGroup.dirty) {
            return;
        }
        this.isLoading = true;
        if (this.id) {
            this.generalSettingsService.updateItem<SimpleModel>(this.id, this.formGroup.value).subscribe({
                next: (response) => {
                    this.invianMessages.success(response.message);
                    this.goToItemsList();
                    this.isLoading = false;
                },
            });
        } else {
            this.generalSettingsService.addItem<SimpleModel>(this.formGroup.value).subscribe({
                next: (response) => {
                    this.invianMessages.success(response.message);
                    this.goToItemsList();
                    this.isLoading = false;
                },
                error: () => {
                    this.isLoading = false;
                },
            });
        }
    }

    getItemData(id: number): void {
        if (id) {
            this.generalSettingsService
                .getItem<SimpleModel>(id, { fields: ['id', 'name', 'description', 'created_at'] })
                .subscribe({
                    next: (response) => {
                        this.actualData = response.data;
                        this.formGroup.patchValue(response.data);
                    },
                });
        }
    }

    cancel(): void {
        if (this.formGroup.dirty) {
            this.invianConfirmation
                .unsavedChanges()
                .afterClosed()
                .subscribe((response) => {
                    if (response === 'confirmed') {
                        this.goToItemsList();
                    }
                });
        } else {
            this.goToItemsList();
        }
    }

    goToItemsList(): void {
        this.router.navigate(['/apps/pop/settings/general'], {
            fragment: 'items',
        });
    }
}
