import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Routes } from '@modules/admin/settings/general/routes/routes.model';
import { RoutesService } from '@modules/admin/settings/general/routes/routes.service';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'routes-basic-information',
    templateUrl: './basic-information.component.html',
    imports: [
        MatButtonModule,
        ReactiveFormsModule,
        MatProgressSpinnerModule,
        MatFormFieldModule,
        MatSelectModule,
        MatInputModule,
        TranslateModule,
        InvianValidationErrorPipe,
    ],
})
export class BasicInformationComponent implements OnChanges {
    @Input() route?: Routes | null;
    @Output() completed = new EventEmitter<Routes>();

    public formGroup: FormGroup;
    public loading = false;

    /**
     * Constructor
     */
    constructor(
        private invianMessages: InvianMessagesService,
        private routesService: RoutesService
    ) {
        this.formGroup = new FormGroup({
            name: new FormControl('', Validators.required),
            description: new FormControl('', Validators.nullValidator),
            type: new FormControl('faces', Validators.required),
        });
        this.formGroup.disable();
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['route']?.currentValue !== undefined) {
            this.formGroup.enable();
            this.setRoute();
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private setRoute(): void {
        if (!this.route) return;

        this.formGroup.patchValue(this.route);
        this.formGroup.controls['type'].disable();
    }

    private add(route: Routes): void {
        this.loading = true;
        this.routesService.addRoute(route).subscribe({
            next: (response) => {
                this.route = response.data;
                this.invianMessages.success(response.message);
                this.loading = false;
                this.formGroup.enable();
                this.formGroup.controls['type'].disable();
                this.formGroup.markAsPristine();

                this.completed.emit(this.route);
            },
            error: () => {
                this.loading = false;
                this.formGroup.enable();
                this.formGroup.controls['type'].disable();
                this.formGroup.markAsPristine();
            },
        });
    }

    /**
     * Saves the route information.
     * @param route - The partial route object to be saved.
     */
    private save(route: Partial<Routes>): void {
        if (!this.route || !this.route.id) {
            return;
        }

        this.loading = true;
        this.routesService.updateRoute(route, this.route.id).subscribe({
            next: (response) => {
                this.route = response.data;
                this.invianMessages.success(response.message);
                this.loading = false;
                this.formGroup.enable();
                this.formGroup.controls['type'].disable();
                this.formGroup.markAsPristine();
            },
            error: () => {
                this.loading = false;
                this.formGroup.enable();
                this.formGroup.controls['type'].disable();
                this.formGroup.markAsPristine();
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public get formControls() {
        return this.formGroup!.controls;
    }

    public onCancel(): void {
        if (this.route) {
            this.formGroup.patchValue(this.route);
        } else {
            this.formGroup.reset();
        }
    }

    /**
     * Edit or save route
     */
    public submit(): void {
        this.formGroup.disable();

        if (this.route) {
            this.save(this.formGroup.value);
        } else {
            this.add(this.formGroup.value);
        }
    }
}
