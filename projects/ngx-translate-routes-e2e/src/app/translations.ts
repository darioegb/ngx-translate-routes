import { TranslationObject } from '@ngx-translate/core'

export const translations: Record<string, TranslationObject> = {
  en: {
    titles: { home: 'Home', team: 'Team {{id}}', member: 'Member {{id}}' },
    routes: { team: 'company' },
  },
  es: {
    titles: { home: 'Inicio', team: 'Equipo {{id}}', member: 'Miembro {{id}}' },
    routes: {
      home: 'inicio',
      search: { root: 'buscar', params: { term: 'termino' } },
      team: 'compañía',
      users: { root: 'usuarios', profile: 'perfil' },
    },
  },
}
