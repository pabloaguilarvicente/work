/* eslint-disable @angular-eslint/no-output-native */
/* eslint-disable @typescript-eslint/no-explicit-any */
import {
    AfterViewInit,
    Component,
    EventEmitter,
    Input,
    input,
    OnChanges,
    OnDestroy,
    OnInit,
    Output,
    SimpleChanges,
} from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { InvianAutofocusDirective } from '@invian/directives/autofocus/autofocus.directive';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { TranslateModule } from '@ngx-translate/core';
import { debounceTime, distinctUntilChanged, Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'invian-search-option-menu',
    templateUrl: './search-option-menu.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        FormsModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        InvianAutofocusDirective,
    ],
})
export class InvianSearchOptionComponent implements OnInit, AfterViewInit, OnDestroy, OnChanges {
    public isInputFocused = false;
    private onDestroy = new Subject<void>();
    private alreadyRestored = false;

    @Input() searchControl: FormControl | any = new FormControl<string | null>(null);
    readonly type = input<'button' | 'field'>('button');
    readonly restoreParams = input<boolean>(false);
    readonly restoreKey = input<string>('search');
    @Input() value?: string | null;

    @Output() readonly search = new EventEmitter<string | null>();

    /**
     * Constructor
     */
    constructor(private invianFiltersService: InvianFiltersService) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    ngOnChanges(changes: SimpleChanges): void {
        if ('value' in changes) {
            this.searchControl.setValue(this.value || null);
        }
    }

    ngOnInit(): void {
        this.getRestoreParams();
    }

    ngAfterViewInit(): void {
        this.searchControlChanges();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Get restore params from filter service
     */
    private getRestoreParams(): void {
        if (this.restoreParams()) {
            const savedFilter = this.invianFiltersService.get(this.restoreKey());
            if (savedFilter) {
                this.searchControl.setValue(savedFilter);
            }
        }

        setTimeout(() => {
            this.alreadyRestored = true;
        }, 501);
    }

    private searchControlChanges(): void {
        this.searchControl.valueChanges
            .pipe(takeUntil(this.onDestroy), debounceTime(500), distinctUntilChanged())
            .subscribe((value: string | null) => {
                this.setRestoreParams();
                if (this.alreadyRestored) {
                    this.search.emit(value);
                }
            });
    }

    /**
     *  Set restore params to filter service
     */
    private setRestoreParams(): void {
        if (this.restoreParams()) {
            this.invianFiltersService.set(this.restoreKey(), this.searchControl.value);
        }
    }
}
