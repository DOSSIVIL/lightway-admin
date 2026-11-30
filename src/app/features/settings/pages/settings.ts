import { Component } from '@angular/core';

@Component({
  selector: 'lw-settings',
  template: `
    <section class="page-heading">
      <div>
        <p class="eyebrow">ADMINISTRATION</p>
        <h1>Paramètres</h1>
      </div>
    </section>
  `,
  styles: `
    :host { display: block; }
    .eyebrow {
      color: var(--brand-blue);
      font-size: 0.68rem;
      font-weight: 750;
      letter-spacing: 0.13em;
      margin: 0 0 9px;
    }
    h1 {
      color: var(--text-strong);
      font-size: clamp(1.7rem, 3vw, 2.1rem);
      letter-spacing: -0.04em;
      margin: 0;
    }
  `,
})
export class Settings {}
