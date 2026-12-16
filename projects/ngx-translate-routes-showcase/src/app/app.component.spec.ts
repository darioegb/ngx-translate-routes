import { TestBed } from '@angular/core/testing'
import { AppComponent } from './app.component'
import {
  provideHttpClient,
  withInterceptorsFromDi,
  withXhr,
} from '@angular/common/http'
import { provideRouter } from '@angular/router'
import { translateProviders } from './app.config'

describe('AppComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(withXhr(), withInterceptorsFromDi()),
        translateProviders,
      ],
    }).compileComponents()
  })

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent)
    expect(fixture.componentInstance).toBeTruthy()
  })

  it('should render the brand and the navigation links', () => {
    const fixture = TestBed.createComponent(AppComponent)
    fixture.detectChanges()
    const compiled = fixture.nativeElement as HTMLElement
    expect(compiled.querySelector('.navbar-brand')?.textContent).toContain(
      'ngx-translate-routes',
    )
    expect(compiled.querySelectorAll('.list-group-item')).toHaveLength(5)
  })

  it('should persist the selected language', () => {
    const fixture = TestBed.createComponent(AppComponent)
    const app = fixture.componentInstance
    app.language = 'es'
    app.changeLanguage()
    expect(localStorage.getItem('lang')).toBe('es')
  })
})
