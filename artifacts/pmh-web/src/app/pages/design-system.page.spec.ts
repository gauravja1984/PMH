import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { DesignSystemPage } from './design-system.page';

describe('DesignSystemPage reactive form', () => {
  async function setup() {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const f = TestBed.createComponent(DesignSystemPage);
    f.detectChanges();
    await f.whenStable();
    return f;
  }
  function type(f: Awaited<ReturnType<typeof setup>>, v: string) {
    const input = f.nativeElement.querySelector('input[formcontrolname="label"]') as HTMLInputElement;
    input.value = v;
    input.dispatchEvent(new Event('input'));
  }
  async function submit(f: Awaited<ReturnType<typeof setup>>) {
    (f.nativeElement.querySelector('button[type="submit"]') as HTMLButtonElement).click();
    f.detectChanges();
    await f.whenStable();
    return f.nativeElement.querySelector('pre.out')!.textContent as string;
  }

  it('rejects an empty label and shows the required error', async () => {
    const f = await setup();
    expect(await submit(f)).toContain('Invalid');
    expect(f.nativeElement.textContent).toContain('A label is required.');
  });

  it('rejects a whitespace-only label', async () => {
    const f = await setup();
    type(f, '    ');
    expect(await submit(f)).toContain('Invalid');
  });

  it('rejects labels over 80 characters', async () => {
    const f = await setup();
    type(f, 'x'.repeat(81));
    expect(await submit(f)).toContain('Invalid');
    expect(f.nativeElement.textContent).toContain('Maximum 80 characters.');
  });

  it('builds a trimmed DiagnosticInput payload when valid, and resets', async () => {
    const f = await setup();
    type(f, '  foundation smoke  ');
    const out = await submit(f);
    expect(JSON.parse(out.replace('// Valid DiagnosticInput\n', ''))).toEqual({ label: 'foundation smoke' });
    (Array.from(f.nativeElement.querySelectorAll('button')) as HTMLButtonElement[]).find((b) => b.textContent?.includes('Reset'))!.click();
    f.detectChanges();
    await f.whenStable();
    expect(f.nativeElement.querySelector('pre.out')!.textContent).toContain('Submit the form');
  });
});
