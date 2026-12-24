import { Component, computed, inject, input } from '@angular/core';
import { GithubUser } from '../github/models';
import { SavedUsers } from '../github/saved-users';

@Component({
  selector: 'app-save-button',
  template: `
    <button type="button" class="button" [attr.aria-pressed]="isSaved()" (click)="toggle()">
      {{ isSaved() ? 'Saved' : 'Save' }}
    </button>
  `,
})
export class SaveButton {
  readonly user = input.required<GithubUser>();

  private readonly saved = inject(SavedUsers);
  protected readonly isSaved = computed(() => this.saved.has(this.user().login));

  protected toggle(): void {
    if (this.isSaved()) this.saved.remove(this.user().login);
    else this.saved.save(this.user());
  }
}
