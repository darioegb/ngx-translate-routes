import { BrowserModule } from '@angular/platform-browser'
import { NgModule } from '@angular/core'
import { AppRoutingModule } from './app-routing.module'
import {
  provideHttpClient,
  withInterceptorsFromDi,
  withXhr,
} from '@angular/common/http'
import { provideTranslateService } from '@ngx-translate/core'
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader'
import { FormsModule } from '@angular/forms'

import { AppComponent } from './app.component'
import { AboutComponent } from './about/about.component'
import { DashboardComponent } from './dashboard/dashboard.component'
import { MyprofileComponent } from './myprofile/myprofile.component'
import { MyaccountComponent } from './myaccount/myaccount.component'
import { NgxTranslateRoutesModule } from 'projects/ngx-translate-routes/src/public-api'
import { NotFoundComponent } from './not-found/not-found.component'

export const translateProviders = provideTranslateService({
  fallbackLang: 'en',
  loader: provideTranslateHttpLoader({
    prefix: '/assets/i18n/',
    suffix: '.json',
  }),
})

@NgModule({
  declarations: [
    AppComponent,
    AboutComponent,
    DashboardComponent,
    MyprofileComponent,
    MyaccountComponent,
    NotFoundComponent,
  ],
  bootstrap: [AppComponent],
  imports: [
    BrowserModule,
    AppRoutingModule,
    FormsModule,
    NgxTranslateRoutesModule.forRoot({
      enableLanguageInPath: true,
      includeDefaultLanguageInPath: true,
    }),
  ],
  providers: [
    provideHttpClient(withXhr(), withInterceptorsFromDi()),
    translateProviders,
  ],
})
export class AppModule {}
