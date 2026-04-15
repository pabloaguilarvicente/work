import { Component, EventEmitter, Input, Output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { ArtsListComponent } from '@modules/admin/apps/pop/work-orders/work-orders-creation/arts-tab/arts-list/arts-list.component';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'pop-wo-arts',
    templateUrl: './arts.component.html',
    imports: [MatButtonModule, TranslateModule, ArtsListComponent],
})
export class ArtsComponent {
    @Input() campaignId!: number | null;
    @Input() loading = false;
    @Input() selectedArts: number[] | null = null;

    @Output() back = new EventEmitter<void>();
    @Output() next = new EventEmitter<void>();
    @Output() artsSelected = new EventEmitter<number[]>();

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onArtsSelected(data: number[]): void {
        this.artsSelected.emit(data);
    }

    public onBack(): void {
        this.back.emit();
    }

    public onNext(): void {
        this.next.emit();
    }
}
