import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { DOC_CATALOG, isKnownDoc } from './core/docs/doc-catalog';
import { buildDiagnosticForm } from './pages/design-system.page';

describe('routing', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()] });
  });

  it('declares every Phase 0 route plus a wildcard', () => {
    expect(routes.map((r) => r.path)).toEqual(['', 'architecture', 'documentation', 'documentation/:name', 'roadmap', 'security', 'design-system', '**']);
    expect(routes.every((r) => typeof r.loadComponent === 'function')).toBe(true);
  });

  it('renders the not-found page for unknown urls', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/covenants');
    expect(harness.routeNativeElement?.textContent).toContain('/covenants');
    expect(TestBed.inject(Router).url).toBe('/covenants');
  });

  it('renders the architecture page', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/architecture');
    expect(harness.routeNativeElement?.textContent).toContain('Layers and boundaries');
  });
});

describe('doc catalogue', () => {
  it('lists the 20 published documents including Entra setup', () => {
    expect(DOC_CATALOG.length).toBe(20);
    expect(isKnownDoc('ENTRA_SSO_SETUP')).toBe(true);
    expect(isKnownDoc('KNOWN_ISSUES')).toBe(true);
    expect(isKnownDoc('../etc/passwd')).toBe(false);
  });
});

describe('diagnostic form', () => {
  it('enforces the DiagnosticInput contract', () => {
    const f = buildDiagnosticForm();
    expect(f.valid).toBe(false);
    f.controls.label.setValue('   ');
    expect(f.valid).toBe(false);
    f.controls.label.setValue('x'.repeat(81));
    expect(f.controls.label.hasError('maxlength')).toBe(true);
    f.controls.label.setValue('foundation smoke');
    expect(f.valid).toBe(true);
  });
});
