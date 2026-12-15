import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { IconComponent } from './icon';

describe('IconComponent', () => {
  it('renderiza los trazos del icono solicitado', () => {
    const fixture = TestBed.createComponent(IconComponent);
    fixture.componentRef.setInput('nombre', 'calendario');
    fixture.componentRef.setInput('tamano', 32);
    fixture.detectChanges();

    const svg = fixture.nativeElement.querySelector('svg') as SVGElement;
    expect(svg.getAttribute('width')).toBe('32');
    expect(fixture.nativeElement.querySelectorAll('path').length).toBeGreaterThan(0);
  });

  it('usa el icono de información para nombres desconocidos', () => {
    const fixture = TestBed.createComponent(IconComponent);
    fixture.componentRef.setInput('nombre', 'no-existe');
    fixture.detectChanges();

    expect(fixture.componentInstance.trazos()).toEqual(
      expect.arrayContaining([expect.stringContaining('M12 22')]),
    );
  });
});
